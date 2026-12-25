"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button, FieldLabel, Modal, TextInput, Toggle, usePersistentState, useToast } from "./ui";
import { DEFAULT_PREFS, parsePrefs, SETTINGS_KEY, type Prefs } from "./settings-prefs";

function sinceLabel(iso: string) {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  if (days < 1) return "Last changed today";
  if (days < 30) return `Last changed ${days} ${days === 1 ? "day" : "days"} ago`;
  const months = Math.floor(days / 30);
  return `Last changed ${months} ${months === 1 ? "month" : "months"} ago`;
}

const NOTIFICATIONS: { key: keyof Omit<Prefs, "language">; title: string; body: string }[] = [
  { key: "orderUpdates", title: "অর্ডার আপডেট", body: "কনফার্মেশন, পাঠানো আর ডেলিভারি, SMS-এ" },
  { key: "whatsapp", title: "হোয়াটসঅ্যাপ মেসেজ", body: "ডেলিভারির রিমাইন্ডার আর সাপোর্টের উত্তর হোয়াটসঅ্যাপে" },
  { key: "restocks", title: "নতুন কালেকশন ও রিস্টক", body: "ঈদ বা নতুন কালেকশন এলে সবার আগে জানুন" },
  { key: "offers", title: "অফার", body: "মাঝে মাঝে বিশেষ অফারের খবর" },
];

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex w-full flex-col gap-2 rounded-[20px] border border-[#e1e4ea] px-6 pb-3 pt-6">
      <h2 className="text-lg font-medium leading-7 tracking-[-0.1px] text-[#181b25]">{title}</h2>
      {children}
    </section>
  );
}

function Row({ title, body, first, children }: { title: string; body: string; first?: boolean; children: React.ReactNode }) {
  return (
    <div className={`flex w-full items-center justify-between gap-4 py-4 ${first ? "" : "border-t border-[#f2f5f8]"}`}>
      <div className="flex min-w-0 flex-col gap-0.5 tracking-[-0.1px]">
        <p className="text-base font-medium leading-6 text-[#181b25]">{title}</p>
        <p className="text-sm leading-5 text-[#717784]">{body}</p>
      </div>
      {children}
    </div>
  );
}

export function SettingsPanel({
  signedIn,
  phone,
  serverPrefs,
  passwordChangedAt,
}: {
  signedIn: boolean;
  phone: string | null;
  serverPrefs: unknown;
  passwordChangedAt: string | null;
}) {
  const toast = useToast();
  const router = useRouter();
  const [prefs, setPrefs] = usePersistentState<Prefs>(SETTINGS_KEY, DEFAULT_PREFS);
  const [dialog, setDialog] = useState<null | "password" | "devices" | "delete">(null);
  const [changedAt, setChangedAt] = useState(passwordChangedAt);

  // Signed-in customers: the account copy of their choices wins over this browser's copy.
  useEffect(() => {
    const saved = parsePrefs(serverPrefs);
    if (!signedIn || !saved) return;
    const t = setTimeout(() => setPrefs(saved), 0);
    return () => clearTimeout(t);
  }, [signedIn, serverPrefs, setPrefs]);

  async function save(next: Prefs, message: string) {
    setPrefs(next);
    if (!signedIn) {
      toast(message);
      return;
    }
    const { error } = await createClient().auth.updateUser({ data: { notification_prefs: next } });
    toast(error ? "এই ডিভাইসে সেভ হয়েছে, অ্যাকাউন্টে সিঙ্ক হয়নি" : message);
  }

  function setLanguage(language: Prefs["language"]) {
    if (language === prefs.language) return;
    save(
      { ...prefs, language },
      language === "bn" ? "Saved. We’ll switch you to বাংলা when the Bangla site launches" : "Language set to English"
    );
  }

  return (
    <>
      <Section title="নোটিফিকেশন">
        {NOTIFICATIONS.map((n, i) => (
          <Row key={n.key} first={i === 0} title={n.title} body={n.body}>
            <Toggle
              label={n.title}
              checked={prefs[n.key]}
              onChange={(v) => save({ ...prefs, [n.key]: v }, `${n.title} ${v ? "on" : "off"}`)}
            />
          </Row>
        ))}
      </Section>

      <Section title="লগইন ও নিরাপত্তা">
        <Row
          first
          title="ফোন নম্বর"
          body={phone ? `+880 ${phone} · অর্ডার কনফার্ম করতে এই নম্বরে কল করি` : "অর্ডার কনফার্ম করতে একটি নম্বর যোগ করুন"}
        >
          <Button onClick={() => router.push("/account")}>{phone ? "বদলান" : "যোগ করুন"}</Button>
        </Row>
        <Row title="পাসওয়ার্ড" body={changedAt ? sinceLabel(changedAt) : "অন্তত ৮ অক্ষর, যা অন্য কোথাও ব্যবহার করেন না"}>
          <Button onClick={() => (signedIn ? setDialog("password") : router.push("/forgot-password"))}>আপডেট</Button>
        </Row>
        <Row title="লগইন করা ডিভাইস" body="এই ব্রাউজার আর অন্য যেখানে লগইন করেছেন">
          <Button onClick={() => setDialog("devices")}>দেখুন</Button>
        </Row>
      </Section>

      <section className="flex w-full flex-col items-start justify-between gap-4 rounded-[20px] border border-[#f8c09f] px-6 py-5 md:flex-row md:items-center">
        <div className="flex flex-1 flex-col gap-0.5 tracking-[-0.1px]">
          <p className="text-base font-medium leading-6 text-[#710610]">অ্যাকাউন্ট মুছুন</p>
          <p className="text-sm leading-5 text-[#717784]">
            প্রোফাইল আর ঠিকানা মুছে যাবে। রিটার্নের জন্য অর্ডারের রেকর্ড থাকবে।
          </p>
        </div>
        <Button variant="danger" onClick={() => setDialog("delete")}>
          অ্যাকাউন্ট মুছুন
        </Button>
      </section>

      <PasswordDialog
        open={dialog === "password"}
        onClose={() => setDialog(null)}
        onChanged={(iso) => {
          setChangedAt(iso);
          setDialog(null);
          toast("পাসওয়ার্ড আপডেট হয়েছে");
        }}
      />

      <Modal open={dialog === "devices"} onClose={() => setDialog(null)} labelledBy="devices-title">
        <div className="flex flex-col gap-5 p-8">
          <h2 id="devices-title" className="text-2xl font-medium leading-8 text-[#181b25]">
            লগইন করা ডিভাইস
          </h2>
          <div className="flex flex-col rounded-2xl bg-[#f5f7fa] px-5">
            <div className="flex items-center justify-between py-4 text-sm">
              <span className="font-medium text-[#181b25]">এই ব্রাউজার</span>
              <span className="rounded-full bg-[#ebf8cc] px-2 py-0.5 text-xs font-medium text-[#1d4b03]">বর্তমান</span>
            </div>
          </div>
          <p className="text-sm leading-5 text-[#525866]">
            ফোন হারিয়েছেন বা অন্যের কম্পিউটারে লগইন করেছিলেন? বাকি সব জায়গা থেকে লগআউট করুন, এখানে লগইন থাকবেন।
          </p>
          <div className="flex gap-3">
            <Button size="md" block onClick={() => setDialog(null)}>
              ঠিক আছে
            </Button>
            <Button
              size="md"
              variant="primary"
              block
              disabled={!signedIn}
              onClick={async () => {
                const { error } = await createClient().auth.signOut({ scope: "others" });
                setDialog(null);
                toast(error ? "অন্য ডিভাইস থেকে লগআউট হয়নি, আবার চেষ্টা করুন" : "অন্য সব ডিভাইস থেকে লগআউট হয়েছে");
              }}
            >
              অন্য ডিভাইস থেকে লগআউট
            </Button>
          </div>
        </div>
      </Modal>

      <Modal open={dialog === "delete"} onClose={() => setDialog(null)} labelledBy="delete-title">
        <div className="flex flex-col gap-5 p-8">
          <h2 id="delete-title" className="pr-8 text-2xl font-medium leading-8 text-[#181b25]">
            MIROON অ্যাকাউন্ট মুছবেন?
          </h2>
          <p className="text-base leading-6 text-[#525866]">
            প্রোফাইল আর সেভ করা ঠিকানা মুছে যাবে। রিটার্নের জন্য অর্ডারের রেকর্ড থাকবে। ভুল করে কিছু না মোছে,
            তাই আমাদের সাপোর্ট টিম অ্যাকাউন্ট মোছার কাজটি করে।
          </p>
          <div className="flex gap-3">
            <Button size="md" block onClick={() => setDialog(null)}>
              অ্যাকাউন্ট রাখুন
            </Button>
            <a
              href="mailto:hello@miroon.example.com?subject=Delete%20my%20MIROON%20account"
              className="flex h-14 whitespace-nowrap flex-1 items-center justify-center rounded-full bg-[#c42c15] px-4 text-base font-medium text-white hover:bg-[#a92410]"
            >
              সাপোর্টে ইমেইল করুন
            </a>
          </div>
        </div>
      </Modal>
    </>
  );
}

function PasswordDialog({
  open,
  onClose,
  onChanged,
}: {
  open: boolean;
  onClose: () => void;
  onChanged: (iso: string) => void;
}) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function close() {
    setPassword("");
    setConfirm("");
    setError(null);
    onClose();
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 8) return setError("অন্তত ৮ অক্ষর দিন।");
    if (password !== confirm) return setError("দুটি পাসওয়ার্ড মেলেনি।");
    setBusy(true);
    const iso = new Date().toISOString();
    const { error: err } = await createClient().auth.updateUser({ password, data: { password_changed_at: iso } });
    setBusy(false);
    if (err) return setError(err.message);
    setPassword("");
    setConfirm("");
    setError(null);
    onChanged(iso);
  }

  return (
    <Modal open={open} onClose={close} labelledBy="password-title">
      <form onSubmit={submit} className="flex flex-col gap-5 p-8">
        <h2 id="password-title" className="pr-8 text-2xl font-medium leading-8 text-[#181b25]">
          পাসওয়ার্ড আপডেট
        </h2>
        <div className="flex flex-col gap-1.5">
          <FieldLabel>নতুন পাসওয়ার্ড</FieldLabel>
          <TextInput
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="অন্তত ৮ অক্ষর"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <FieldLabel>নতুন পাসওয়ার্ড আবার দিন</FieldLabel>
          <TextInput
            type="password"
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />
        </div>
        {error && <p className="text-sm leading-5 text-[#c42c15]">{error}</p>}
        <div className="flex gap-3">
          <Button size="md" block onClick={close}>
            বাতিল
          </Button>
          <Button size="md" variant="primary" block type="submit" disabled={busy}>
            {busy ? "সেভ হচ্ছে…" : "পাসওয়ার্ড সেভ করুন"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
