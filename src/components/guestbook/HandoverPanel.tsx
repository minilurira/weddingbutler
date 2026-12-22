"use client";

import { useState } from "react";
import type { HandoverInfo, HandoverPerson } from "@/lib/guestbook/api";
import { GB } from "./ui";

const input: React.CSSProperties = { width: "100%", border: 0, borderBottom: "1px solid #DDDDDD", padding: "10px 2px", fontSize: 16, fontFamily: "inherit", outline: "none", borderRadius: 0, boxSizing: "border-box", background: "transparent" };
const cap: React.CSSProperties = { fontSize: 12.5, color: "#888888", marginTop: 6 };

/**
 * 축의 기록 화면(예식 전)의 "축의금 인계" 메뉴: 예식이 끝난 뒤 축의금을 인계받을 분을 신랑신부가 미리 정한다.
 * 양가 분리(프리미엄)는 신랑측·신부측 각각, 그 밖은 한 분. 예식 시작 전까지 고칠 수 있다. apiUrl = 기록 주소 + /handover
 */
export default function HandoverPanel({ info, apiUrl }: { info: HandoverInfo; apiUrl: string }) {
  const [people, setPeople] = useState<HandoverPerson[]>(info.people);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const editable = info.editable;
  const many = people.length > 1;

  function set(i: number, key: "name" | "relation" | "phone", value: string) {
    setPeople((list) => list.map((p, j) => (j === i ? { ...p, [key]: value } : p)));
  }

  async function save() {
    setBusy(true);
    setNote(null);
    try {
      const res = await fetch(apiUrl, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ people }) });
      const body = (await res.json().catch(() => ({}))) as { ok?: boolean; message?: string; people?: HandoverPerson[] };
      if (!res.ok || !body.ok) throw new Error(body.message || "저장하지 못했어요.");
      if (body.people) setPeople(body.people);
      setNote({ ok: true, text: "저장했어요. 예식이 끝나면 이 분께 축의금을 인계해 드릴게요." });
    } catch (e) {
      setNote({ ok: false, text: e instanceof Error ? e.message : "저장하지 못했어요." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ padding: "8px 0 24px", color: GB.text }}>
      <div style={{ fontSize: 15, fontWeight: 500, marginBottom: 4 }}>축의금 인계받을 분</div>
      <div style={{ fontSize: 12.5, color: "#999999", marginBottom: 18, lineHeight: 1.6 }}>
        예식이 끝나면 버틀러가 축의금과 기록을 이 분께 직접 전해 드려요. 신랑신부님은 예식 직후 바쁘시니 부모님이나 가까운 가족분으로 정해 주세요.
      </div>

      {people.map((p, i) => (
        <div key={p.side || i} style={{ marginBottom: 22 }}>
          {many && p.side && <div style={{ fontSize: 13.5, fontWeight: 600, color: GB.pink, marginBottom: 4 }}>{p.side}</div>}
          <div style={{ display: "flex", gap: 10 }}>
            <div style={{ flex: 1 }}>
              <input value={p.name} maxLength={20} readOnly={!editable} onChange={(e) => set(i, "name", e.target.value)} placeholder="홍길동" style={input} />
              <div style={cap}>이름</div>
            </div>
            <div style={{ flex: 1 }}>
              <input value={p.relation} maxLength={20} readOnly={!editable} onChange={(e) => set(i, "relation", e.target.value)} placeholder="예: 신랑 아버지" style={input} />
              <div style={cap}>관계</div>
            </div>
          </div>
          <div style={{ marginTop: 10 }}>
            <input value={p.phone} inputMode="tel" readOnly={!editable} onChange={(e) => set(i, "phone", e.target.value.replace(/[^0-9-]/g, ""))} placeholder="010-0000-0000" style={input} />
            <div style={cap}>휴대폰 번호 (현장에서 연락드릴 때만 써요)</div>
          </div>
        </div>
      ))}

      {note && <div role="status" style={{ textAlign: "center", fontSize: 13, color: note.ok ? "#2F6B4F" : "#C0392B", marginBottom: 12 }}>{note.text}</div>}
      {editable && (
        <button type="button" disabled={busy} onClick={save} style={{ width: "100%", padding: 15, borderRadius: 26, border: 0, background: GB.text, color: "#FFFFFF", fontSize: 15, cursor: "pointer", fontFamily: "inherit", opacity: busy ? 0.6 : 1 }}>
          {busy ? "저장 중…" : "저장하기"}
        </button>
      )}
      <div style={{ background: GB.gray, borderRadius: 10, padding: 14, fontSize: 12.5, color: "#777777", lineHeight: 1.7, marginTop: 18 }}>
        {editable
          ? "예식 시작 전까지 언제든 고칠 수 있어요. 예식 당일 바뀌면 현장 버틀러에게 말씀해 주세요."
          : "예식이 시작돼서 여기서는 더 고칠 수 없어요. 바뀌었다면 현장 버틀러에게 말씀해 주세요."}
      </div>
    </div>
  );
}
