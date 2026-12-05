"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const SB = "https://njyawtigajaiskqbmhvt.supabase.co";
const KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5qeWF3dGlnYWphaXNrcWJtaHZ0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODc2MDc5MjcsImV4cCI6MjEwMzE4MzkyN30.iwyAmzn1FWFEDQK73Ln4zeXqLDtzoljlZ0hQyXkrBWg";
const TG = "https://t.me/thewatchmenprayernetworkintl";
const QKEY = "ffc_desk_queue";
const LKEY = "ffc_desk_label";
const TKEY = "ffc_testi_queue";
const NIGHTS = ["Sun 6", "Mon 7", "Tue 8"];

async function sbRpc(fn, body) {
  const r = await fetch(SB + "/rest/v1/rpc/" + fn, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: KEY, Authorization: "Bearer " + KEY },
    body: JSON.stringify(body || {}),
  });
  if (!r.ok) throw new Error("rpc-" + r.status);
  const t = await r.text();
  return t ? JSON.parse(t) : null;
}
async function sbInsert(row) {
  const r = await fetch(SB + "/rest/v1/faith_fire_registrations", {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: KEY, Authorization: "Bearer " + KEY, Prefer: "return=minimal" },
    body: JSON.stringify(row),
  });
  if (!r.ok) throw new Error("insert-" + r.status);
}

function loadQueue() { try { return JSON.parse(localStorage.getItem(QKEY) || "[]"); } catch (e) { return []; } }
function saveQueue(q) { try { localStorage.setItem(QKEY, JSON.stringify(q)); } catch (e) {} }
function loadTestiQueue() { try { return JSON.parse(localStorage.getItem(TKEY) || "[]"); } catch (e) { return []; } }
function saveTestiQueue(q) { try { localStorage.setItem(TKEY, JSON.stringify(q)); } catch (e) {} }
async function sbInsertTesti(row) {
  const r = await fetch(SB + "/rest/v1/faith_fire_testimonies", {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: KEY, Authorization: "Bearer " + KEY, Prefer: "return=minimal" },
    body: JSON.stringify(row),
  });
  if (!r.ok) throw new Error("tinsert-" + r.status);
}
const digits = (s) => String(s || "").replace(/[^0-9]/g, "");

export default function DeskApp() {
  const [desk, setDesk] = useState("A");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [nights, setNights] = useState([]);
  const [firstTime, setFirstTime] = useState(null);
  const [member, setMember] = useState(null);
  const [inTg, setInTg] = useState(null);
  const [saved, setSaved] = useState(null);
  const [warn, setWarn] = useState(false);
  const [msg, setMsg] = useState("");
  const [count, setCount] = useState(null);
  const [online, setOnline] = useState(true);
  const [pending, setPending] = useState(0);
  const [admin, setAdmin] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [pass, setPass] = useState("");
  const [adminMsg, setAdminMsg] = useState("");
  const [csvText, setCsvText] = useState(null);
  const [hasT, setHasT] = useState(null);
  const [tWhat, setTWhat] = useState("");
  const [tStory, setTStory] = useState("");
  const [tPending, setTPending] = useState(0);
  const [testiRows, setTestiRows] = useState(null);
  const nameRef = useRef(null);
  const phoneRef = useRef(null);

  useEffect(() => {
    const p = new URLSearchParams(window.location.search).get("desk");
    if (p) { setDesk(p); try { localStorage.setItem(LKEY, p); } catch (e) {} }
    else { try { const s = localStorage.getItem(LKEY); if (s) setDesk(s); } catch (e) {} }
    setOnline(navigator.onLine);
    setPending(loadQueue().length);
    const on = () => setOnline(true), off = () => setOnline(false);
    addEventListener("online", on); addEventListener("offline", off);
    const t = setInterval(() => { sync(); }, 25000);
    refreshCount();
    nameRef.current && nameRef.current.focus();
    return () => { clearInterval(t); removeEventListener("online", on); removeEventListener("offline", off); };
  }, []);

  const refreshCount = useCallback(async () => {
    try { const n = await sbRpc("ffc_registration_count"); setCount(n); setOnline(true); }
    catch (e) { /* keep last */ }
  }, []);

  const sync = useCallback(async () => {
    const q = loadQueue();
    const rest = [];
    for (const row of q) {
      try { await sbInsert(row); } catch (e) { rest.push(row); }
    }
    saveQueue(rest);
    setPending(rest.length);
    if (rest.length < q.length) refreshCount();
    const tq = loadTestiQueue();
    const trest = [];
    for (const row of tq) {
      try { await sbInsertTesti(row); } catch (e) { trest.push(row); }
    }
    saveTestiQueue(trest);
    setTPending(trest.length);
  }, [refreshCount]);

  const submit = useCallback(async () => {
    if (!name.trim()) { nameRef.current && nameRef.current.focus(); setMsg("Name is required"); return; }
    if (digits(phone).length < 7) { phoneRef.current && phoneRef.current.focus(); setMsg("Phone is required"); return; }
    if (hasT === true && !tStory.trim()) { setMsg("They said they have a testimony. Write it, or tap No."); return; }
    setMsg("");
    const row = {
      source: "desk",
      desk_label: desk,
      full_name: name.trim(),
      phone: phone.trim(),
      email: email.trim() || null,
      first_time: firstTime,
      is_member: member,
      in_telegram: inTg,
      notes: nights.length ? "Nights: " + nights.join(", ") : null,
    };
    if (navigator.onLine) {
      try {
        const dup = await sbRpc("ffc_phone_registered", { p_phone: phone.trim() });
        if (dup && !warn) { setWarn(true); return; }
      } catch (e) { /* offline mid-check: just insert */ }
    }
    const go = async () => {
      let ok = false;
      if (navigator.onLine) {
        try { await sbInsert(row); ok = true; } catch (e) { ok = false; }
      }
      if (!ok) { const q = loadQueue(); q.push(row); saveQueue(q); setPending(q.length); }
      if (hasT === true) {
        const trow = {
          name: (name.trim().split(/\s+/)[0]) || null,
          what: tWhat.trim() || null,
          story: tStory.trim(),
          contact: phone.trim() || null,
          consent: true,
          source: "desk",
        };
        let tok = false;
        if (navigator.onLine) { try { await sbInsertTesti(trow); tok = true; } catch (e) { tok = false; } }
        if (!tok) { const tq = loadTestiQueue(); tq.push(trow); saveTestiQueue(tq); setTPending(tq.length); }
      }
      setSaved({ n: name.trim(), p: phone.trim(), tg: inTg === false });
      refreshCount();
      setName(""); setPhone(""); setEmail(""); setNights([]); setFirstTime(null); setMember(null); setInTg(null); setWarn(false);
      setHasT(null); setTWhat(""); setTStory("");
      setTimeout(() => { setSaved(null); nameRef.current && nameRef.current.focus(); }, 2600);
    };
    go();
  }, [name, phone, email, nights, firstTime, member, inTg, desk, warn, hasT, tWhat, tStory, refreshCount]);

  const loadTestiAdmin = useCallback(async () => {
    try { setTestiRows(await sbRpc("ffc_testimony_admin", { p_pass: pass })); }
    catch (e) { setAdminMsg("Wrong passphrase or network error"); }
  }, [pass]);



  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Enter" && !saved) {
        if (document.activeElement === nameRef.current && nameRef.current.value) { e.preventDefault(); phoneRef.current && phoneRef.current.focus(); }
        else if (document.activeElement === phoneRef.current && phoneRef.current.value && !email) { e.preventDefault(); submit(); }
      }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [submit, saved]);

  const toggleNight = (n) => setNights((v) => (v.includes(n) ? v.filter((x) => x !== n) : v.concat(n)));
  const seg = (val, setter, q) => (
    <div className="dzqrow">
      <div className="dzqlabel">{q}</div>
      <div className="dzseg">
        <button type="button" className={val === true ? "dzon dzyes" : ""} onClick={() => setter(true)}>Yes</button>
        <button type="button" className={val === false ? "dzon dzno" : ""} onClick={() => setter(false)}>No</button>
      </div>
    </div>
  );

  const exportCsv = async () => {
    setAdminMsg("Loading…");
    try {
      const rows = await sbRpc("ffc_export", { p_pass: pass });
      const cols = ["created_at", "source", "desk_label", "full_name", "phone", "email", "first_time", "is_member", "in_telegram", "notes"];
      const esc = (v) => '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"';
      const csv = [cols.join(",")].concat(rows.map((r) => cols.map((c) => esc(r[c])).join(","))).join("\n");
      setCsvText(csv);
      try {
        const blob = new Blob([csv], { type: "text/csv" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = "faith-fire-registrations.csv";
        document.body.appendChild(a); a.click(); a.remove();
      } catch (x) { /* download not available on this device: the copy box below still has everything */ }
      const ft = rows.filter((r) => r.first_time === true).length;
      const tg = rows.filter((r) => r.in_telegram === false).length;
      setAdminMsg("Exported " + rows.length + " rows. First-timers: " + ft + ". Not yet on Telegram: " + tg + ".");
    } catch (e) { setAdminMsg("Wrong passphrase or network error"); }
  };

  const copyCsv = async () => {
    try { await navigator.clipboard.writeText(csvText || ""); } catch (e) {
      const ta = document.createElement("textarea"); ta.value = csvText || "";
      document.body.appendChild(ta); ta.select(); document.execCommand("copy"); ta.remove();
    }
    setAdminMsg("CSV copied. Paste it into WhatsApp or Sheets.");
  };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [submit, saved]);

  const toggleNight = (n) => setNights((v) => (v.includes(n) ? v.filter((x) => x !== n) : v.concat(n)));
  const seg = (val, setter, q) => (
    <div className="dzqrow">
      <div className="dzqlabel">{q}</div>
      <div className="dzseg">
        <button type="button" className={val === true ? "dzon dzyes" : ""} onClick={() => setter(true)}>Yes</button>
        <button type="button" className={val === false ? "dzon dzno" : ""} onClick={() => setter(false)}>No</button>
      </div>
    </div>
  );

  const exportCsv = async () => {
    setAdminMsg("Loading…");
    try {
      const rows = await sbRpc("ffc_export", { p_pass: pass });
      const cols = ["created_at", "source", "desk_label", "full_name", "phone", "email", "first_time", "is_member", "in_telegram", "notes"];
      const esc = (v) => '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"';
      const csv = [cols.join(",")].concat(rows.map((r) => cols.map((c) => esc(r[c])).join(","))).join("\n");
      const blob = new Blob([csv], { type: "text/csv" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "faith-fire-registrations.csv";
      document.body.appendChild(a); a.click(); a.remove();
      const ft = rows.filter((r) => r.first_time === true).length;
      const tg = rows.filter((r) => r.in_telegram === false).length;
      setAdminMsg("Exported " + rows.length + " rows. First-timers: " + ft + ". Not yet on Telegram: " + tg + ".");
    } catch (e) { setAdminMsg("Wrong passphrase or network error"); }
  };

  return (
    <main className="dsk">
      <style>{`
        .dsk{min-height:100vh;background:#100707;color:#FFF2D8;font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;padding:14px 14px 40px;max-width:560px;margin:0 auto}
        .dsk *{box-sizing:border-box}
        .dztop{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:14px}
        .dzbrand{display:flex;align-items:center;gap:10px}
        .dzbrand b{font-size:15px;letter-spacing:.4px;display:block;line-height:1.15}
        .dzbrand span{font-size:11px;color:#B8A49A;display:block}
        .dzlogo{width:40px;height:40px;border-radius:10px;background:#6E1117;display:flex;align-items:center;justify-content:center;font-weight:800;color:#FFB72E;font-size:15px}
        .dzcount{display:flex;align-items:center;gap:8px;background:rgba(255,242,216,.05);border:1px solid rgba(255,242,216,.12);border-radius:999px;padding:7px 13px;font-size:13px;white-space:nowrap}
        .dzcount b{color:#FFB72E}
        .dzdot{width:8px;height:8px;border-radius:50%;background:#35d07f}
        .dzdot.dzoff{background:#FF6A16}
        .dzcard{background:rgba(255,242,216,.04);border:1px solid rgba(255,242,216,.12);border-radius:16px;padding:16px}
        .fl{display:block;font-size:12px;letter-spacing:.6px;text-transform:uppercase;color:#B8A49A;margin:14px 0 6px}
        .fl:first-of-type{margin-top:0}
        .dzinp{width:100%;background:rgba(0,0,0,.35);border:1px solid rgba(255,242,216,.16);border-radius:12px;padding:15px 14px;font-size:18px;color:#FFF2D8;outline:none}
        .dzinp:focus{border-color:#FF6A16}
        .dzta{min-height:110px;resize:vertical}
        .dzchips{display:flex;gap:8px;flex-wrap:wrap}
        .dzchip{border:1px solid rgba(255,242,216,.2);background:transparent;color:#FFF2D8;border-radius:999px;padding:10px 16px;font-size:14px}
        .dzchip.dzon{background:#6E1117;border-color:#FFB72E;color:#FFB72E}
        .dzqrow{margin-top:14px}
        .dzqlabel{font-size:14px;margin-bottom:7px}
        .dzseg{display:flex;gap:8px}
        .dzseg button{flex:1;border:1px solid rgba(255,242,216,.2);background:transparent;color:#FFF2D8;border-radius:12px;padding:13px 0;font-size:16px}
        .dzseg button.dzon.dzyes{background:#143d24;border-color:#35d07f;color:#8ef0b8}
        .dzseg button.dzon.dzno{background:#3d1414;border-color:#FF6A16;color:#ffb08a}
        .dzsave{margin-top:20px;width:100%;background:linear-gradient(180deg,#FF6A16,#c4470f);border:none;border-radius:14px;color:#fff;font-size:19px;font-weight:700;padding:17px 0;letter-spacing:.3px}
        .dzsave:active{transform:scale(.985)}
        .dzwarn{margin-top:12px;background:#3d1414;border:1px solid #FF6A16;border-radius:12px;padding:12px;font-size:14px;color:#ffd9c2}
        .dzwarn button{margin-top:8px;background:#FF6A16;color:#100707;border:none;border-radius:9px;padding:9px 14px;font-weight:700}
        .dzmsg{margin-top:10px;font-size:13px;color:#FF6A16;min-height:18px}
        .dzoverlay{position:fixed;inset:0;background:rgba(16,7,7,.96);display:flex;align-items:center;justify-content:center;z-index:50;padding:20px}
        .dzokcard{text-align:center;max-width:340px;width:100%}
        .dzokcard .dzbig{width:72px;height:72px;border-radius:50%;background:#143d24;border:2px solid #35d07f;color:#8ef0b8;font-size:34px;display:flex;align-items:center;justify-content:center;margin:0 auto 14px}
        .dzokcard h2{font-size:24px;margin:0 0 6px;color:#FFB72E}
        .dzokcard p{color:#B8A49A;font-size:14px;margin:0 0 14px}
        .dzokbtns{display:flex;gap:10px;justify-content:center}
        .dzokbtns button{background:rgba(255,242,216,.08);border:1px solid rgba(255,242,216,.2);color:#FFF2D8;border-radius:11px;padding:11px 16px;font-size:14px}
        .dzfoot{margin-top:26px;text-align:center;color:#B8A49A;font-size:12px;line-height:1.7}
        .dzfoot button{background:none;border:none;color:#B8A49A;text-decoration:underline;font-size:12px;cursor:pointer}
        .dzadmin{margin-top:14px;background:rgba(255,242,216,.04);border:1px solid rgba(255,242,216,.12);border-radius:14px;padding:14px;text-align:left}
        .dzadmin h3{margin:0 0 10px;font-size:14px;color:#FFB72E}
        .dzadmin .dzarow{display:flex;gap:8px;margin-top:10px}
        .admin .dzinp{font-size:15px;padding:11px 12px}
        .dzadmin button.dzb{background:#6E1117;border:1px solid #FFB72E;color:#FFB72E;border-radius:10px;padding:10px 14px;font-size:14px;font-weight:600}
        .dzadmin p{font-size:13px;color:#B8A49A;margin:8px 0 0}
        .dzbadge{background:#FF6A16;color:#100707;border-radius:999px;font-size:11px;font-weight:700;padding:2px 8px;margin-left:6px}
        .slip{display:none}
        @media print{
          body *{visibility:hidden}
          #ffc-slip,#ffc-slip *{visibility:visible}
          #ffc-slip{display:block;position:absolute;top:0;left:0;width:100%;padding:28px;color:#111;font-family:Arial,sans-serif}
        }
      `}</style>

      <div className="dztop">
        <div className="dzbrand">
          <div className="dzlogo">FF</div>
          <div><b>Faith &amp; Fire &rsquo;26</b><span>Registration Desk</span></div>
        </div>
        <div className="dzcount"><span className={online ? "dzdot" : "dzdot dzoff"} /> <b>{count == null ? "…" : count}</b> saved{pending > 0 && <span className="dzbadge">{pending} offline</span>}</div>
      </div>

      {saved ? (
        <div className="dzoverlay">
          <div className="dzokcard">
            <div className="dzbig">✓</div>
            <h2>{saved.n}</h2>
            <p>{saved.p} · You are registered for the Faith &amp; Fire Crusade</p>
            <div className="dzokbtns">
              <button onClick={() => window.print()}>Print slip</button>
            </div>
            {saved.tg && <p style={{ marginTop: 12 }}>Not on Telegram yet? Join: <a href={TG} style={{ color: "#FFB72E" }}>t.me/thewatchmenprayernetworkintl</a></p>}
          </div>
        </div>
      ) : (
        <div className="dzcard">
          <label className="fl" htmlFor="dname">Full name</label>
          <input id="dname" className="dzinp" ref={nameRef} value={name} onChange={(e) => setName(e.target.value)} autoCapitalize="words" autoComplete="off" placeholder="Full name" />

          <label className="fl" htmlFor="dphone">Phone number</label>
          <input id="dphone" className="dzinp" ref={phoneRef} value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" inputMode="tel" autoComplete="off" placeholder="0803 000 0000" />

          <label className="fl" htmlFor="demail">Email <span style={{ textTransform: "none" }}>(optional)</span></label>
          <input id="demail" className="dzinp" value={email} onChange={(e) => setEmail(e.target.value)} type="email" inputMode="email" autoComplete="off" placeholder="name@email.com" />

          <div className="dzqrow">
            <div className="dzqlabel" style={{ color: "#B8A49A", fontSize: 12, textTransform: "uppercase", letterSpacing: ".6px" }}>Nights attending</div>
            <div className="dzchips">
              {NIGHTS.map((n) => <button key={n} type="button" className={"dzchip" + (nights.includes(n) ? " dzon" : "")} onClick={() => toggleNight(n)}>{n}</button>)}
            </div>
          </div>

          {seg(firstTime, setFirstTime, "Is this your first time at Faith & Fire Crusade?")}
          {seg(member, setMember, "Are you a member of The Watchmen Prayer Network?")}
          {seg(inTg, setInTg, "Are you in our Telegram channel?")}

          {seg(hasT, setHasT, "Do you have a testimony?")}
          {hasT === true && (
            <>
              <label className="fl" htmlFor="dtwhat">What did the Lord do?</label>
              <input id="dtwhat" className="dzinp" value={tWhat} onChange={(e) => setTWhat(e.target.value)} placeholder="One line, e.g. He opened a door" />
              <label className="fl" htmlFor="dtstory">Their testimony</label>
              <textarea id="dtstory" className="dzinp dzta" value={tStory} onChange={(e) => setTStory(e.target.value)} placeholder="Tell it the way it happened" />
            </>
          )}

          {warn && (
            <div className="dzwarn">
              This phone number is already registered. Saving again will add a second entry.
              <div><button type="button" onClick={() => { setWarn(false); submit(); }}>Save anyway</button></div>
            </div>
          )}

          <button type="button" className="dzsave" onClick={submit}>Save &amp; Next person</button>
          <div className="dzmsg">{msg}{!online && " · offline: entries are saved on this phone and sync automatically"}</div>
        </div>
      )}

      <div className="dzfoot">
        Faith &amp; Fire Crusade &rsquo;26 · Dec 6–8 · 4:30 PM daily · Crusade Ground, Abraka<br />
        <button onClick={() => setAdmin(!admin)}>{admin ? "hide desk tools" : "desk tools"}</button>
      </div>

      {admin && (
        <div className="dzadmin">
          <h3>Desk tools</h3>
          {!unlocked ? (
            <div className="dzarow">
              <input className="dzinp" type="password" value={pass} onChange={(e) => setPass(e.target.value)} placeholder="Passphrase" />
              <button className="dzb" onClick={() => { if (pass) { setUnlocked(true); loadTestiAdmin(); } }}>Unlock</button>
            </div>
          ) : (
            <>
              <div className="dzarow">
                <button className="dzb" onClick={exportCsv}>Export CSV</button>
                <button className="dzb" onClick={() => { sync(); setAdminMsg("Syncing…"); }}>Sync offline entries</button>
              </div>
              <p>Waiting to sync: {pending} · Total saved: {count == null ? "…" : count}</p>
              <p>After exporting, open the CSV in Excel or Google Sheets. Columns: time, source (site or desk), desk, name, phone, email, first time, member, telegram, nights.</p>
              {csvText && (
                <div style={{ marginTop: 10 }}>
                  <textarea readOnly value={csvText} onFocus={(e) => e.target.select()} style={{ width: "100%", minHeight: 170, fontSize: 12, lineHeight: 1.5, background: "rgba(255,242,216,.06)", color: "#FFF2D8", border: "1px solid rgba(255,242,216,.18)", borderRadius: 10, padding: 10, fontFamily: "monospace" }} />
                  <button className="dzb" style={{ marginTop: 6 }} onClick={copyCsv}>Copy CSV</button>
                </div>
              )}
              <h3 style={{ marginTop: 16 }}>Testimonies captured at the desk</h3>
              {testiRows == null ? <p>Loading…</p> : testiRows.length === 0 ? <p>None yet.</p> : testiRows.slice(0, 15).map((r) => (
                <div key={r.id} style={{ borderTop: "1px solid rgba(255,242,216,.12)", paddingTop: 8, marginTop: 8 }}>
                  <p style={{ margin: 0 }}><b style={{ color: "#FFB72E" }}>{r.what || r.name || "Testimony"}</b></p>
                  <p style={{ margin: "4px 0" }}>{String(r.story || "").slice(0, 110)}{(r.story || "").length > 110 ? "…" : ""}</p>
                  <p style={{ margin: 0 }}>{r.name || "Anonymous"} · {r.source} · {new Date(r.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</p>
                </div>
              ))}            </>
          )}
          {adminMsg && <p style={{ color: "#FFB72E" }}>{adminMsg}</p>}
        </div>
      )}

      <div id="ffc-slip" className="slip">
        <div style={{ border: "2px solid #6E1117", borderRadius: 12, padding: 18, maxWidth: 420, margin: "0 auto" }}>
          <div style={{ fontWeight: 800, fontSize: 20, color: "#6E1117" }}>FAITH &amp; FIRE CRUSADE &rsquo;26</div>
          <div style={{ fontSize: 12, color: "#555", margin: "2px 0 12px" }}>DELSU Prays · The Watchmen Prayer Network Int&rsquo;l</div>
          <div style={{ fontSize: 13, lineHeight: 1.9 }}>
            <b>Name:</b> {saved ? saved.n : ""}<br />
            <b>Phone:</b> {saved ? saved.p : ""}<br />
            <b>Registered:</b> {saved ? new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : ""} · Desk {desk}
          </div>
          <div style={{ marginTop: 12, fontSize: 12, color: "#333" }}>
            Dec 6–8, 2026 · 4:30 PM daily · Crusade Ground, opposite Gospel Stars Church, off Olori 19 Road, Abraka
          </div>
          <div style={{ marginTop: 10, fontSize: 12, fontWeight: 700, color: "#6E1117" }}>You are registered. Come expecting!</div>
        </div>
      </div>
    </main>
  );
}
