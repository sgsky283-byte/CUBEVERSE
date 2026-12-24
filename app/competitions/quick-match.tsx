"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type QuickStats = {
  user_id: string;
  points: number;
  wins: number;
  losses: number;
  matches_played: number;
};
type QuickQueue = { user_id: string; points_at_join: number; queued_at: string };
type QuickMatch = {
  id: string;
  player_one_id: string;
  player_two_id: string;
  points_at_start: number;
  status: "in_progress" | "awaiting_confirmation" | "disputed" | "completed";
  first_reported_winner_id: string | null;
  first_reported_by: string | null;
  second_reported_winner_id: string | null;
  created_at: string;
  completed_at: string | null;
};
type QuickProfile = { id: string; username: string; display_name: string | null };

const emptyStats: QuickStats = {
  user_id: "",
  points: 0,
  wins: 0,
  losses: 0,
  matches_played: 0,
};

function displayName(profile?: QuickProfile) {
  return profile?.display_name?.trim() || profile?.username || "CUBER";
}

export default function QuickMatchArena() {
  const [userId, setUserId] = useState("");
  const [myStats, setMyStats] = useState<QuickStats>(emptyStats);
  const [queue, setQueue] = useState<QuickQueue | null>(null);
  const [matches, setMatches] = useState<QuickMatch[]>([]);
  const [leaderboard, setLeaderboard] = useState<QuickStats[]>([]);
  const [profiles, setProfiles] = useState<Record<string, QuickProfile>>({});
  const [selectedWinner, setSelectedWinner] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const refresh = useCallback(async () => {
    const supabase = createClient();
    const [{ data: authData }, boardResult] = await Promise.all([
      supabase.auth.getUser(),
      supabase
        .from("quick_match_stats")
        .select("user_id,points,wins,losses,matches_played")
        .order("points", { ascending: false })
        .order("wins", { ascending: false })
        .order("losses", { ascending: true })
        .limit(20),
    ]);

    const user = authData.user;
    setUserId(user?.id || "");
    let stats: QuickStats | null = null;
    let queueRow: QuickQueue | null = null;
    let userMatches: QuickMatch[] = [];

    if (user) {
      const [statsResult, queueResult, matchResult] = await Promise.all([
        supabase
          .from("quick_match_stats")
          .select("user_id,points,wins,losses,matches_played")
          .eq("user_id", user.id)
          .maybeSingle(),
        supabase
          .from("quick_match_queue")
          .select("user_id,points_at_join,queued_at")
          .eq("user_id", user.id)
          .maybeSingle(),
        supabase
          .from("quick_matches")
          .select("id,player_one_id,player_two_id,points_at_start,status,first_reported_winner_id,first_reported_by,second_reported_winner_id,created_at,completed_at")
          .or(`player_one_id.eq.${user.id},player_two_id.eq.${user.id}`)
          .order("created_at", { ascending: false })
          .limit(12),
      ]);
      stats = statsResult.data as QuickStats | null;
      queueRow = queueResult.data as QuickQueue | null;
      userMatches = (matchResult.data || []) as QuickMatch[];
    }

    const boardRows = (boardResult.data || []) as QuickStats[];
    const ids = Array.from(new Set([
      ...boardRows.map((row) => row.user_id),
      ...userMatches.flatMap((match) => [match.player_one_id, match.player_two_id]),
      ...(user ? [user.id] : []),
    ]));

    let profileMap: Record<string, QuickProfile> = {};
    if (ids.length) {
      const { data: profileRows } = await supabase
        .from("profiles")
        .select("id,username,display_name")
        .in("id", ids);
      profileMap = Object.fromEntries(
        ((profileRows || []) as QuickProfile[]).map((profile) => [profile.id, profile])
      );
    }

    setMyStats(stats || { ...emptyStats, user_id: user?.id || "" });
    setQueue(queueRow);
    setMatches(userMatches);
    setLeaderboard(boardRows);
    setProfiles(profileMap);
    setLoading(false);

    const hasActiveMatch = userMatches.some((match) => match.status !== "completed");
    if (user && queueRow && !hasActiveMatch) {
      const { data: queueStatus } = await supabase.rpc("join_quick_match_queue");
      if (queueStatus?.status === "matched") {
        setMessage("حریف پیدا شد! مسابقه‌ات آماده است.");
      }
    }
  }, []);

  useEffect(() => {
    void refresh();
    const interval = window.setInterval(() => void refresh(), 5000);
    return () => window.clearInterval(interval);
  }, [refresh]);

  const activeMatch = matches.find((match) => match.status !== "completed") || null;
  const completedMatches = matches.filter((match) => match.status === "completed");
  const opponentId = activeMatch
    ? activeMatch.player_one_id === userId
      ? activeMatch.player_two_id
      : activeMatch.player_one_id
    : "";

  useEffect(() => {
    if (activeMatch) {
      setSelectedWinner(activeMatch.first_reported_winner_id || userId || activeMatch.player_one_id);
    }
  }, [activeMatch?.id, activeMatch?.first_reported_winner_id, userId]);

  async function joinQueue() {
    if (!userId) {
      window.location.href = "/login";
      return;
    }
    setBusy(true);
    setMessage("");
    const { data, error } = await createClient().rpc("join_quick_match_queue");
    if (error) setMessage(error.message);
    else if (data?.status === "waiting") setMessage("وارد صف شدی؛ منتظر حریف هم‌امتیازت هستیم.");
    else if (data?.status === "matched") setMessage("حریف پیدا شد! مسابقه‌ات آماده است.");
    else if (data?.status === "awaiting_confirmation") setMessage("یک مسابقه در انتظار تأیید نتیجه داری.");
    await refresh();
    setBusy(false);
  }

  async function leaveQueue() {
    setBusy(true);
    const { error } = await createClient().rpc("leave_quick_match_queue");
    setMessage(error ? error.message : "از صف انتظار خارج شدی.");
    await refresh();
    setBusy(false);
  }

  async function submitResult() {
    if (!activeMatch || !selectedWinner) return;
    setBusy(true);
    const { data, error } = await createClient().rpc("report_quick_match_result", {
      p_match_id: activeMatch.id,
      p_winner_id: selectedWinner,
    });
    if (error) setMessage(error.message);
    else if (data?.status === "awaiting_confirmation") setMessage("نتیجه ثبت شد؛ منتظر تأیید حریف هستیم.");
    else if (data?.status === "completed") setMessage("نتیجه با تأیید هر دو نفر نهایی شد؛ ۱۰ امتیاز به برنده رسید.");
    else if (data?.status === "disputed") setMessage("نتیجه‌ها متفاوت بود؛ مسابقه برای بررسی نگه داشته شد و امتیازی ثبت نشد.");
    await refresh();
    setBusy(false);
  }

  function nameOf(id: string) {
    return displayName(profiles[id]);
  }

  return (
    <section className="quick-match-arena">
      <div className="quick-match-hero">
        <div className="eyebrow">CUBEVERSE · QUICK DUELS</div>
        <h2>RANDOM <span>1V1 ARENA</span></h2>
        <p>با یک کیوبِر هم‌امتیاز روبه‌رو شو، رقابت کن و برای رتبه بهتر بجنگ.</p>
        <div className="quick-match-rules">
          <div><strong>+10</strong><small>امتیاز هر برد</small></div>
          <div><strong>0</strong><small>امتیاز باخت</small></div>
          <div><strong>±0</strong><small>اختلاف امتیاز حریف</small></div>
        </div>
      </div>

      <div className="quick-match-layout">
        <div className="quick-match-main">
          <article className="platform-card quick-match-queue-card">
            <div className="action-row">
              <span className="eyebrow">MATCHMAKING</span>
              <span className={queue ? "quick-match-live" : "quick-match-idle"}>
                {queue ? "SEARCHING" : activeMatch ? "MATCH ACTIVE" : "READY"}
              </span>
            </div>
            <h3>پیدا کردن حریف هم‌امتیاز</h3>
            <p>سیستم فقط بازیکنانی را جفت می‌کند که امتیاز فعلی‌شان دقیقاً با امتیاز تو برابر باشد.</p>
            <div className="quick-match-your-score">
              <span>امتیاز فعلی تو</span>
              <strong>{myStats.points}</strong>
              <small>{myStats.wins} برد · {myStats.losses} باخت</small>
            </div>
            {activeMatch ? (
              <div className="quick-match-state">
                <b>{activeMatch.status === "disputed" ? "نتیجه نیاز به بررسی دارد" : "حریف پیدا شد!"}</b>
                <span>رقیب: {nameOf(opponentId)} · امتیاز زمان جفت‌شدن: {activeMatch.points_at_start}</span>
                {activeMatch.status === "in_progress" && <p>مسابقه را برگزار کنید؛ سپس هر دو نفر باید یک برنده یکسان را ثبت کنند.</p>}
                {activeMatch.status === "awaiting_confirmation" && (
                  <p>
                    {activeMatch.first_reported_by === userId
                      ? "گزارش تو ثبت شده؛ منتظر تأیید حریف هستیم."
                      : `حریف نتیجه را ${nameOf(activeMatch.first_reported_winner_id || "")} اعلام کرده؛ تو هم نتیجه را تأیید کن یا برنده دیگری را انتخاب کن.`}
                  </p>
                )}
                {activeMatch.status === "disputed" && <p>دو گزارش با هم فرق دارند؛ تا بررسی نتیجه امتیازی داده نمی‌شود.</p>}
                {activeMatch.status !== "disputed" && activeMatch.first_reported_by !== userId && (
                  <div className="quick-match-report">
                    <label htmlFor="quick-match-winner">برنده مسابقه</label>
                    <select id="quick-match-winner" value={selectedWinner} onChange={(event) => setSelectedWinner(event.target.value)}>
                      <option value={activeMatch.player_one_id}>{nameOf(activeMatch.player_one_id)}</option>
                      <option value={activeMatch.player_two_id}>{nameOf(activeMatch.player_two_id)}</option>
                    </select>
                    <button className="primary-btn" disabled={busy || !selectedWinner} onClick={submitResult}>
                      {busy ? "در حال ثبت…" : activeMatch.status === "awaiting_confirmation" ? "تأیید نتیجه" : "ثبت نتیجه مسابقه"}
                    </button>
                  </div>
                )}
              </div>
            ) : queue ? (
              <div className="quick-match-waiting">
                <span className="quick-match-pulse" />
                <div><b>در صف انتظار هستی</b><small>امتیاز مورد جست‌وجو: {queue.points_at_join} · جست‌وجو خودکار ادامه دارد.</small></div>
                <button className="secondary-btn" disabled={busy} onClick={leaveQueue}>خروج از صف</button>
              </div>
            ) : (
              <button className="primary-btn quick-match-find" disabled={busy || loading} onClick={joinQueue}>
                {busy ? "در حال اتصال…" : userId ? "پیدا کردن حریف رندوم" : "ورود و شروع مسابقه"}
              </button>
            )}
            {message && <p className="quick-match-message" role="status">{message}</p>}
            <small className="quick-match-note">برای ثبت امتیاز، هر دو بازیکن باید نتیجه یکسانی را تأیید کنند. اگر اختلاف داشته باشند، امتیازی ثبت نمی‌شود.</small>
          </article>

          <article className="platform-card">
            <div className="action-row"><span className="eyebrow">YOUR PERFORMANCE</span><span className="quick-match-muted">QUICK MATCH STATS</span></div>
            <div className="quick-match-stats-grid">
              <div><small>امتیاز</small><strong>{myStats.points}</strong></div>
              <div><small>برد</small><strong>{myStats.wins}</strong></div>
              <div><small>باخت</small><strong>{myStats.losses}</strong></div>
              <div><small>مسابقه</small><strong>{myStats.matches_played}</strong></div>
            </div>
          </article>

          <article className="platform-card">
            <div className="action-row"><span className="eyebrow">MATCH HISTORY</span><span className="quick-match-muted">LAST MATCHES</span></div>
            {completedMatches.length ? completedMatches.slice(0, 8).map((match) => {
              const opponent = match.player_one_id === userId ? match.player_two_id : match.player_one_id;
              const won = match.first_reported_winner_id === userId;
              return <div className="quick-match-history-row" key={match.id}>
                <span className={won ? "quick-match-win" : "quick-match-loss"}>{won ? "WIN" : "LOSS"}</span>
                <b>vs {nameOf(opponent)}</b>
                <strong>{won ? "+10" : "0"} pts</strong>
                <small>{new Date(match.completed_at || match.created_at).toLocaleDateString()}</small>
              </div>;
            }) : <p className="quick-match-muted">{loading ? "در حال بارگذاری…" : "هنوز مسابقه‌ای ثبت نکرده‌ای."}</p>}
          </article>
        </div>

        <aside className="quick-match-side">
          <article className="platform-card">
            <div className="eyebrow">GLOBAL QUICK RANKING</div>
            <h3>رنکینگ مسابقات رندوم</h3>
            <p className="quick-match-muted">رتبه‌بندی مستقل؛ فقط امتیاز مسابقات 1v1.</p>
            {leaderboard.length ? leaderboard.slice(0, 15).map((row, index) => (
              <div className="quick-match-rank-row" key={row.user_id}>
                <b className={index < 3 ? "quick-match-top-rank" : ""}>{String(index + 1).padStart(2, "0")}</b>
                <span><strong>{nameOf(row.user_id)}</strong><small>{row.wins} برد · {row.losses} باخت</small></span>
                <strong>{row.points}</strong>
              </div>
            )) : <p className="quick-match-muted">{loading ? "در حال بارگذاری رنکینگ…" : "هنوز بازیکنی در رنکینگ نیست."}</p>}
          </article>
        </aside>
      </div>
      <div className="quick-match-footer"><Link href="/rankings">رنکینگ رسمی WCA</Link><span>و</span><Link href="/leagues">لیگ‌های CUBEVERSE</Link><span>جدا از این رنکینگ هستند.</span></div>
    </section>
  );
}
