"use client";

import { useEffect, useState } from "react";
import {
  Search,
  UserPlus,
  X,
  Zap,
} from "@/components/peylo-icons";
import type { FriendProfile, Friendship, UserProfile } from "@/lib/types";
import { initials } from "@/lib/progress-utils";
import {
  loadFriendsLeaderboard,
  loadFriendships,
  respondToFriendRequest,
  searchUsersByUsername,
  sendFriendRequest,
} from "@/lib/user-data";

function PageHeader({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <header className="mb-6">
      <h1 className="mt-2 text-3xl font-black tracking-[-0.035em] text-[var(--text-bright)] sm:text-4xl">
        {title}
      </h1>
      <p className="mt-2 max-w-xl text-[15px] leading-6 text-[var(--text-secondary)]">
        {description}
      </p>
    </header>
  );
}

type LeaderboardEntry = {
  id: string;
  name: string;
  username: string | null;
  avatar_url: string | null;
  xp: number;
  streak: number;
  current: boolean;
};

export function FriendsView({
  userId,
  profile,
}: {
  userId: string;
  profile: UserProfile;
}) {
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [friendships, setFriendships] = useState<Friendship[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<FriendProfile[]>([]);
  const [message, setMessage] = useState("");

  async function refresh() {
    const [board, friends] = await Promise.all([
      loadFriendsLeaderboard(userId, profile),
      loadFriendships(userId),
    ]);
    setLeaderboard(board);
    setFriendships(friends);
  }

  useEffect(() => {
    let active = true;

    async function load() {
      const [board, friends] = await Promise.all([
        loadFriendsLeaderboard(userId, profile),
        loadFriendships(userId),
      ]);
      if (!active) return;
      setLeaderboard(board);
      setFriendships(friends);
    }

    void load();
    return () => {
      active = false;
    };
  }, [userId, profile]);

  useEffect(() => {
    if (searchQuery.length < 2) return;

    let active = true;
    const timer = setTimeout(async () => {
      const results = await searchUsersByUsername(searchQuery, userId);
      if (!active) return;
      const existingIds = new Set(
        friendships.flatMap((f) => [f.requester_id, f.addressee_id]),
      );
      setSearchResults(results.filter((r) => !existingIds.has(r.id)));
    }, 300);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [searchQuery, userId, friendships]);

  async function handleAddFriend(friendId: string) {
    const result = await sendFriendRequest(userId, friendId);
    if (result.error) {
      setMessage(result.error);
    } else {
      setMessage("Friend request sent!");
      setSearchQuery("");
      await refresh();
    }
  }

  async function handleRespond(id: string, status: "accepted" | "declined") {
    await respondToFriendRequest(id, status);
    await refresh();
  }

  const pendingIncoming = friendships.filter(
    (f) => f.status === "pending" && f.addressee_id === userId,
  );

  const myRank = leaderboard.findIndex((e) => e.current) + 1;

  return (
    <>
      <PageHeader
        title="Friends"
        description="Add friends by username and compete on the XP leaderboard together."
      />

      <div className="app-card mb-5 p-5">
        <div className="flex items-start gap-3">
          <div>
            <p className="font-extrabold text-[var(--text-bright)]">
              {leaderboard.length > 1
                ? `You're #${myRank} among friends`
                : "Add friends to compete"}
            </p>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              {friendships.filter((f) => f.status === "accepted").length} friend
              {friendships.filter((f) => f.status === "accepted").length !== 1
                ? "s"
                : ""}{" "}
              · {profile.total_xp.toLocaleString()} XP
            </p>
          </div>
        </div>
      </div>

      <div className="app-card mb-5 p-5">
        <label className="text-sm font-extrabold text-[var(--text-bright)]">
          Find friends
        </label>
        <div className="relative mt-3">
          <Search
            size={18}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]"
          />
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by username..."
            className="focus-ring w-full rounded-xl border-2 border-[var(--card-stroke)] bg-[var(--surface-elevated)] py-3 pl-10 pr-4 text-sm font-semibold text-[var(--text-bright)] outline-none placeholder:text-[var(--text-secondary)]"
          />
        </div>
        {message && (
          <p className="mt-2 text-sm font-semibold text-[var(--primary)]">{message}</p>
        )}
        {searchQuery.length >= 2 && searchResults.length > 0 && (
          <ul className="mt-3 divide-y divide-[var(--card-stroke)] rounded-xl border-2 border-[var(--card-stroke)]">
            {searchResults.map((user) => (
              <li
                key={user.id}
                className="flex items-center gap-3 px-4 py-3"
              >
                <Avatar name={user.display_name ?? user.username} url={user.avatar_url} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold text-[var(--text-bright)]">
                    {user.display_name ?? user.username}
                  </p>
                  <p className="text-xs text-[var(--text-secondary)]">
                    @{user.username}
                  </p>
                </div>
                <button
                  onClick={() => handleAddFriend(user.id)}
                  className="focus-ring flex items-center gap-1.5 rounded-lg bg-[var(--secondary)] px-3 py-2 text-xs font-extrabold text-white"
                >
                  <UserPlus size={14} />
                  Add
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {pendingIncoming.length > 0 && (
        <div className="app-card mb-5 overflow-hidden">
          <div className="border-b-2 border-[var(--card-stroke)] px-5 py-4">
            <h2 className="font-extrabold text-[var(--text-bright)]">
              Friend requests
            </h2>
          </div>
          <ul>
            {pendingIncoming.map((f) => (
              <li
                key={f.id}
                className="flex items-center gap-3 border-b border-[var(--card-stroke)] px-5 py-3.5 last:border-0"
              >
                <Avatar
                  name={f.friend?.display_name ?? f.friend?.username}
                  url={f.friend?.avatar_url}
                />
                <span className="flex-1 font-bold text-[var(--text-bright)]">
                  {f.friend?.display_name ?? f.friend?.username}
                </span>
                <button
                  onClick={() => handleRespond(f.id, "accepted")}
                  className="focus-ring rounded-lg bg-[var(--primary)] px-3 py-1.5 text-xs font-extrabold text-[var(--surface)]"
                >
                  Accept
                </button>
                <button
                  onClick={() => handleRespond(f.id, "declined")}
                  aria-label="Decline"
                  className="focus-ring text-[var(--text-secondary)]"
                >
                  <X size={18} />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="app-card overflow-hidden">
        <div className="border-b-2 border-[var(--card-stroke)] px-5 py-4">
          <h2 className="font-extrabold text-[var(--text-bright)]">
            Friend leaderboard
          </h2>
        </div>
        {leaderboard.length <= 1 ? (
          <div className="px-5 py-10 text-center">
            <p className="font-bold text-[var(--text-bright)]">No friends yet</p>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Search for usernames above to add friends and compete.
            </p>
          </div>
        ) : (
          <ol>
            {leaderboard.map((user, index) => (
              <li
                key={user.id}
                className={`flex items-center gap-4 border-b border-[var(--card-stroke)] px-4 py-3.5 last:border-0 sm:px-5 ${
                  user.current ? "bg-[rgba(97,175,239,.10)]" : ""
                }`}
              >
                <span
                  className={`w-7 text-center text-sm font-black ${
                    index < 3
                      ? "text-[var(--warning)]"
                      : "text-[var(--text-secondary)]"
                  }`}
                >
                  {index + 1}
                </span>
                <Avatar name={user.name} url={user.avatar_url} />
                <div className="min-w-0 flex-1">
                  <span className="block font-bold text-[var(--text-bright)]">
                    {user.name}
                    {user.current && (
                      <span className="ml-1.5 text-xs font-extrabold text-[var(--secondary)]">
                        (you)
                      </span>
                    )}
                  </span>
                  {user.username && (
                    <span className="text-xs text-[var(--text-secondary)]">
                      @{user.username}
                    </span>
                  )}
                </div>
                <span className="flex items-center gap-1.5 font-extrabold text-[var(--secondary)]">
                  <Zap size={17} fill="currentColor" />
                  {user.xp.toLocaleString()} XP
                </span>
              </li>
            ))}
          </ol>
        )}
      </div>
    </>
  );
}

function Avatar({
  name,
  url,
}: {
  name: string | null | undefined;
  url: string | null | undefined;
}) {
  if (url) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={url}
        alt=""
        className="size-11 rounded-full border-2 border-[var(--nav-stroke)] object-cover"
      />
    );
  }
  return (
    <div className="flex size-11 items-center justify-center rounded-full bg-[var(--surface-elevated)] text-sm font-black text-[var(--text-primary)]">
      {initials(name)}
    </div>
  );
}
