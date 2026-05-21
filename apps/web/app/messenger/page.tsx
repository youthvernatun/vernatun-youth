"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { io, type Socket } from "socket.io-client";
import { ApiError, apiRequest } from "@/lib/api";
import { getSocketBaseUrl } from "@/lib/config";
import { useAuthStore } from "@/lib/auth-store";
import { formatDateTime, memberCountLabel } from "@/lib/ui-hy";

type RoomRow = Readonly<{
    id: string;
    name: string | null;
    isGroup: boolean;
    members: ReadonlyArray<{
        user: { id: string; name: string; photoUrl: string | null };
    }>;
}>;

type MessageRow = Readonly<{
    id: string;
    roomId: string;
    senderId: string;
    content: string | null;
    fileUrl: string | null;
    type: string;
    createdAt: string;
    sender: { id: string; name: string; photoUrl: string | null };
}>;

type UserSearchHit = Readonly<{
    id: string;
    name: string;
    photoUrl: string | null;
}>;

function directRoomLabel(room: RoomRow, currentUserId: string): string {
    if (room.isGroup) {
        return room.name ?? "Խումբ";
    }
    const other = room.members.find((m) => m.user.id !== currentUserId)?.user;
    return other?.name ?? "Անձնական";
}

function directRoomPeer(
    room: RoomRow,
    currentUserId: string,
): { id: string; name: string; photoUrl: string | null } | null {
    if (room.isGroup) {
        return null;
    }
    const other = room.members.find((m) => m.user.id !== currentUserId)?.user;
    return other !== undefined
        ? { id: other.id, name: other.name, photoUrl: other.photoUrl }
        : null;
}

function roomListSubtitle(room: RoomRow): string {
    if (room.isGroup) {
        return memberCountLabel(room.members.length);
    }
    return "Անձնական հաղորդագրություն";
}

export default function MessengerPage(): React.ReactElement {
    const token = useAuthStore((s) => s.token);
    const user = useAuthStore((s) => s.user);
    const [rooms, setRooms] = useState<RoomRow[]>([]);
    const [roomId, setRoomId] = useState<string | null>(null);
    const [messages, setMessages] = useState<MessageRow[]>([]);
    const [text, setText] = useState<string>("");
    const [dmSearchQuery, setDmSearchQuery] = useState<string>("");
    const [dmSearchHits, setDmSearchHits] = useState<UserSearchHit[]>([]);
    const [dmSearchLoading, setDmSearchLoading] = useState<boolean>(false);
    const [groupName, setGroupName] = useState<string>("");
    const [groupPickQuery, setGroupPickQuery] = useState<string>("");
    const [groupPickHits, setGroupPickHits] = useState<UserSearchHit[]>([]);
    const [groupPickLoading, setGroupPickLoading] = useState<boolean>(false);
    const [groupMembers, setGroupMembers] = useState<UserSearchHit[]>([]);
    const [error, setError] = useState<string | null>(null);
    const socketRef = useRef<Socket | null>(null);
    const roomIdRef = useRef<string | null>(null);

    const base = useMemo(() => getSocketBaseUrl(), []);

    const activeRoom = useMemo(
        () => (roomId === null ? null : rooms.find((r) => r.id === roomId) ?? null),
        [rooms, roomId],
    );

    useEffect(() => {
        roomIdRef.current = roomId;
    }, [roomId]);

    async function refreshRooms(): Promise<void> {
        if (token === null) {
            return;
        }
        const list = await apiRequest<RoomRow[]>("/chat/rooms", { token });
        setRooms(list);
    }

    useEffect(() => {
        if (token === null) {
            return;
        }
        void (async () => {
            try {
                await refreshRooms();
            } catch (e: unknown) {
                if (e instanceof ApiError) {
                    setError(e.message);
                }
            }
        })();
    }, [token]);

    useEffect(() => {
        if (token === null) {
            return;
        }
        const socket = io(`${base}/messenger`, {
            auth: { token },
            transports: ["websocket"],
        });
        socketRef.current = socket;
        socket.on("connect", () => {
            void (async () => {
                try {
                    const list = await apiRequest<RoomRow[]>("/chat/rooms", { token });
                    const ids = list.map((r) => r.id);
                    socket.emit("chat:joinRooms", { roomIds: ids });
                } catch {
                    /* ignore */
                }
            })();
        });
        socket.on("chat:message", (msg: MessageRow) => {
            setMessages((prev) => {
                if (prev.some((m) => m.id === msg.id)) {
                    return prev;
                }
                if (msg.roomId !== roomIdRef.current) {
                    return prev;
                }
                return [...prev, msg];
            });
        });
        socket.on("notification", () => {
            /* optional: could refetch notifications */
        });
        return () => {
            socket.disconnect();
            socketRef.current = null;
        };
    }, [base, token]);

    useEffect(() => {
        if (token === null || roomId === null) {
            setMessages([]);
            return;
        }
        void (async () => {
            try {
                const rows = await apiRequest<MessageRow[]>(`/chat/rooms/${roomId}/messages`, {
                    token,
                });
                setMessages(rows);
                const s = socketRef.current;
                if (s?.connected) {
                    s.emit("chat:joinRooms", { roomIds: [roomId] });
                }
            } catch (e: unknown) {
                if (e instanceof ApiError) {
                    setError(e.message);
                }
            }
        })();
    }, [token, roomId]);

    useEffect(() => {
        if (token === null) {
            setDmSearchHits([]);
            return;
        }
        const q = dmSearchQuery.trim();
        if (q.length < 2) {
            setDmSearchHits([]);
            setDmSearchLoading(false);
            return;
        }
        setDmSearchLoading(true);
        const handle = window.setTimeout(() => {
            void (async () => {
                try {
                    const rows = await apiRequest<UserSearchHit[]>(
                        `/users/search?q=${encodeURIComponent(q)}`,
                        { token },
                    );
                    setDmSearchHits(rows);
                } catch (e: unknown) {
                    if (e instanceof ApiError) {
                        setError(e.message);
                    }
                    setDmSearchHits([]);
                } finally {
                    setDmSearchLoading(false);
                }
            })();
        }, 320);
        return () => {
            window.clearTimeout(handle);
        };
    }, [dmSearchQuery, token]);

    useEffect(() => {
        if (token === null) {
            setGroupPickHits([]);
            return;
        }
        const q = groupPickQuery.trim();
        if (q.length < 2) {
            setGroupPickHits([]);
            setGroupPickLoading(false);
            return;
        }
        setGroupPickLoading(true);
        const handle = window.setTimeout(() => {
            void (async () => {
                try {
                    const rows = await apiRequest<UserSearchHit[]>(
                        `/users/search?q=${encodeURIComponent(q)}`,
                        { token },
                    );
                    setGroupPickHits(rows);
                } catch (e: unknown) {
                    if (e instanceof ApiError) {
                        setError(e.message);
                    }
                    setGroupPickHits([]);
                } finally {
                    setGroupPickLoading(false);
                }
            })();
        }, 320);
        return () => {
            window.clearTimeout(handle);
        };
    }, [groupPickQuery, token]);

    async function sendText(): Promise<void> {
        if (token === null || roomId === null || socketRef.current === null) {
            return;
        }
        socketRef.current.emit("chat:send", {
            roomId,
            type: "TEXT",
            content: text,
        });
        setText("");
    }

    async function openDirectChat(targetUserId: string): Promise<void> {
        if (token === null) {
            return;
        }
        try {
            const room = await apiRequest<{ id: string }>("/chat/rooms/direct", {
                method: "POST",
                token,
                body: { targetUserId },
            });
            setDmSearchQuery("");
            setDmSearchHits([]);
            await refreshRooms();
            setRoomId(room.id);
            socketRef.current?.emit("chat:joinRooms", { roomIds: [room.id] });
        } catch (e: unknown) {
            if (e instanceof ApiError) {
                alert(e.message);
            }
        }
    }

    function addGroupMember(hit: UserSearchHit): void {
        if (user !== null && hit.id === user.id) {
            return;
        }
        setGroupMembers((prev) => {
            if (prev.some((m) => m.id === hit.id)) {
                return prev;
            }
            return [...prev, hit];
        });
        setGroupPickQuery("");
        setGroupPickHits([]);
    }

    function removeGroupMember(id: string): void {
        setGroupMembers((prev) => prev.filter((m) => m.id !== id));
    }

    async function createGroup(): Promise<void> {
        if (token === null) {
            return;
        }
        const memberIds = groupMembers.map((m) => m.id);
        try {
            const room = await apiRequest<{ id: string }>("/chat/rooms/group", {
                method: "POST",
                token,
                body: { name: groupName, memberIds },
            });
            setGroupName("");
            setGroupMembers([]);
            setGroupPickQuery("");
            setGroupPickHits([]);
            await refreshRooms();
            setRoomId(room.id);
            socketRef.current?.emit("chat:joinRooms", { roomIds: [room.id] });
        } catch (e: unknown) {
            if (e instanceof ApiError) {
                alert(e.message);
            }
        }
    }

    async function onPickFile(file: File): Promise<void> {
        if (token === null || roomId === null || socketRef.current === null) {
            return;
        }
        const purpose = "chat";
        const presign = await apiRequest<{ uploadUrl: string; fileUrl: string }>("/uploads/presign", {
            method: "POST",
            token,
            body: {
                purpose,
                contentType: file.type || "application/octet-stream",
                fileName: file.name,
            },
        });
        const put = await fetch(presign.uploadUrl, {
            method: "PUT",
            headers: { "Content-Type": file.type || "application/octet-stream" },
            body: file,
        });
        if (!put.ok) {
            alert("Վերբեռնումը ձախողվեց");
            return;
        }
        const isAudio = file.type.startsWith("audio/");
        socketRef.current.emit("chat:send", {
            roomId,
            type: isAudio ? "VOICE" : "FILE",
            fileUrl: presign.fileUrl,
        });
    }

    if (token === null || user === null) {
        return (
            <div className="card-brand mx-auto max-w-lg text-center">
                <p className="prose-brand">
                    <Link href="/login" className="link-brand">
                        Մուտք գործեք
                    </Link>{" "}
                    զրույցներից օգտվելու համար։
                </p>
            </div>
        );
    }

    return (
        <div className="grid gap-8 md:grid-cols-3">
            <div className="space-y-5 md:col-span-1">
                <div>
                    <p className="heading-section mb-1">Զրույց</p>
                    <h1 className="heading-page text-2xl text-white md:text-3xl">Զրույցներ</h1>
                </div>
                {error !== null ? <p className="text-sm text-red-300">{error}</p> : null}
                <div className="relative rounded-xl border border-brand-border bg-brand-surface/90 p-4 text-sm shadow-brand">
                    <div className="font-bold uppercase tracking-wide text-brand-orange">Նոր զրույց</div>
                    <p className="mt-1 text-xs text-brand-muted">
                        Փնտրեք անունով (անուն, ազգանուն կամ երկուսն էլ)։ Սեղմեք՝ անձնական զրույց բացելու
                        համար։
                    </p>
                    <input
                        value={dmSearchQuery}
                        onChange={(e) => {
                            setDmSearchQuery(e.target.value);
                        }}
                        placeholder="Փնտրել մարդկանց…"
                        className="input-brand text-sm"
                        autoComplete="off"
                    />
                    {dmSearchLoading ? (
                        <p className="mt-2 text-xs text-brand-muted">Փնտրվում է…</p>
                    ) : null}
                    {dmSearchQuery.trim().length >= 2 && !dmSearchLoading && dmSearchHits.length === 0 ? (
                        <p className="mt-2 text-xs text-brand-muted">Համընկնումներ չկան։</p>
                    ) : null}
                    {dmSearchHits.length > 0 ? (
                        <ul className="mt-2 max-h-48 space-y-1 overflow-y-auto rounded-lg border border-brand-border bg-brand-navy/50 p-1">
                            {dmSearchHits.map((hit) => (
                                <li key={hit.id}>
                                    <button
                                        type="button"
                                        className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left transition hover:bg-brand-orange/15"
                                        onClick={() => void openDirectChat(hit.id)}
                                    >
                                        {hit.photoUrl !== null ? (
                                            // eslint-disable-next-line @next/next/no-img-element
                                            <img
                                                src={hit.photoUrl}
                                                alt=""
                                                className="h-8 w-8 shrink-0 rounded-full object-cover"
                                            />
                                        ) : (
                                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-elevated text-xs font-bold text-brand-orange">
                                                {hit.name.slice(0, 1).toUpperCase()}
                                            </span>
                                        )}
                                        <span className="font-semibold text-brand-cream">{hit.name}</span>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    ) : null}
                </div>
                <div className="rounded-xl border border-brand-border bg-brand-surface/90 p-4 text-sm shadow-brand">
                    <div className="font-bold uppercase tracking-wide text-brand-orange">Նոր խումբ</div>
                    <input
                        value={groupName}
                        onChange={(e) => {
                            setGroupName(e.target.value);
                        }}
                        placeholder="Խմբի անվանում"
                        className="input-brand text-sm"
                    />
                    <p className="mt-2 text-xs text-brand-muted">Ավելացնել անունով՝</p>
                    <input
                        value={groupPickQuery}
                        onChange={(e) => {
                            setGroupPickQuery(e.target.value);
                        }}
                        placeholder="Փնտրել անդամներ ավելացնելու…"
                        className="input-brand text-sm"
                        autoComplete="off"
                    />
                    {groupPickLoading ? (
                        <p className="mt-2 text-xs text-brand-muted">Փնտրվում է…</p>
                    ) : null}
                    {groupPickQuery.trim().length >= 2 &&
                    !groupPickLoading &&
                    groupPickHits.length === 0 ? (
                        <p className="mt-2 text-xs text-brand-muted">Համընկնումներ չկան։</p>
                    ) : null}
                    {groupPickHits.length > 0 ? (
                        <ul className="mt-2 max-h-36 space-y-1 overflow-y-auto rounded-lg border border-brand-border bg-brand-navy/50 p-1">
                            {groupPickHits.map((hit) => (
                                <li key={hit.id}>
                                    <button
                                        type="button"
                                        disabled={user !== null && hit.id === user.id}
                                        className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left transition enabled:hover:bg-brand-orange/15 disabled:cursor-not-allowed disabled:opacity-40"
                                        onClick={() => {
                                            addGroupMember(hit);
                                        }}
                                    >
                                        {hit.photoUrl !== null ? (
                                            // eslint-disable-next-line @next/next/no-img-element
                                            <img
                                                src={hit.photoUrl}
                                                alt=""
                                                className="h-8 w-8 shrink-0 rounded-full object-cover"
                                            />
                                        ) : (
                                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-elevated text-xs font-bold text-brand-orange">
                                                {hit.name.slice(0, 1).toUpperCase()}
                                            </span>
                                        )}
                                        <span className="font-semibold text-brand-cream">{hit.name}</span>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    ) : null}
                    {groupMembers.length > 0 ? (
                        <ul className="mt-3 flex flex-wrap gap-2">
                            {groupMembers.map((m) => (
                                <li
                                    key={m.id}
                                    className="flex items-center gap-1 rounded-full border border-brand-orange/50 bg-brand-orange/10 py-1 pl-3 pr-1 text-xs font-semibold text-brand-cream"
                                >
                                    {m.name}
                                    <button
                                        type="button"
                                        className="rounded-full px-2 py-0.5 text-brand-muted hover:bg-brand-navy hover:text-brand-cream"
                                        aria-label={`Հեռացնել ${m.name}`}
                                        onClick={() => {
                                            removeGroupMember(m.id);
                                        }}
                                    >
                                        ×
                                    </button>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="mt-2 text-xs text-brand-muted">Դեռ անդամներ չեն ավելացվել։</p>
                    )}
                    <button
                        type="button"
                        className="btn-primary mt-3 w-full text-xs"
                        onClick={() => void createGroup()}
                    >
                        Ստեղծել խումբ
                    </button>
                </div>
                <ul className="space-y-2">
                    {rooms.map((r) => {
                        const peer = r.isGroup ? null : directRoomPeer(r, user.id);
                        return (
                            <li key={r.id}>
                                <button
                                    type="button"
                                    className={`flex w-full items-center gap-3 rounded-xl border-2 px-3 py-2.5 text-left text-sm font-semibold transition ${
                                        roomId === r.id
                                            ? "border-brand-orange bg-brand-orange/10 text-white"
                                            : "border-brand-border bg-brand-elevated/40 text-brand-cream hover:border-brand-orange/40"
                                    }`}
                                    onClick={() => {
                                        setRoomId(r.id);
                                    }}
                                >
                                    {r.isGroup ? (
                                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-elevated text-lg text-brand-orange">
                                            #
                                        </span>
                                    ) : peer !== null && peer.photoUrl !== null ? (
                                        // eslint-disable-next-line @next/next/no-img-element
                                        <img
                                            src={peer.photoUrl}
                                            alt=""
                                            className="h-10 w-10 shrink-0 rounded-full object-cover"
                                        />
                                    ) : (
                                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-elevated text-sm font-extrabold text-brand-orange">
                                            {(peer?.name ?? "?").slice(0, 1).toUpperCase()}
                                        </span>
                                    )}
                                    <span className="min-w-0 flex-1">
                                        <span className="block truncate">{directRoomLabel(r, user.id)}</span>
                                        <span className="block truncate text-xs font-normal text-brand-muted">
                                            {roomListSubtitle(r)}
                                        </span>
                                    </span>
                                </button>
                            </li>
                        );
                    })}
                </ul>
            </div>
            <div className="md:col-span-2">
                {roomId === null ? (
                    <p className="prose-brand text-center md:pt-24">Ընտրեք կամ ստեղծեք զրույց։</p>
                ) : (
                    <div className="flex h-[32rem] flex-col overflow-hidden rounded-2xl border-2 border-brand-border bg-brand-surface shadow-brand">
                        {activeRoom !== null ? (
                            <div className="flex shrink-0 items-center justify-between gap-3 border-b border-brand-border bg-brand-navy/60 px-4 py-3">
                                <div className="min-w-0">
                                    <h2 className="truncate text-base font-bold text-white">
                                        {directRoomLabel(activeRoom, user.id)}
                                    </h2>
                                    <p className="truncate text-xs text-brand-muted">
                                        {roomListSubtitle(activeRoom)}
                                    </p>
                                </div>
                                {(() => {
                                    const peer = directRoomPeer(activeRoom, user.id);
                                    return peer !== null ? (
                                        <Link
                                            href={`/users/${peer.id}`}
                                            className="link-brand shrink-0 text-xs font-semibold"
                                        >
                                            Անձնական էջ
                                        </Link>
                                    ) : null;
                                })()}
                            </div>
                        ) : null}
                        <div className="flex-1 space-y-2 overflow-y-auto p-4 text-sm">
                            {messages.map((m) => (
                                <div
                                    key={m.id}
                                    className="rounded-xl border border-brand-border/60 bg-brand-elevated/60 p-3"
                                >
                                    <div className="text-xs font-bold uppercase tracking-wide text-brand-orange">
                                        {m.sender.name}
                                    </div>
                                    {m.type === "TEXT" ? (
                                        <div className="mt-1 text-brand-cream">{m.content}</div>
                                    ) : m.fileUrl !== null ? (
                                        <a
                                            href={m.fileUrl}
                                            className="link-brand mt-1 inline-block text-sm"
                                            target="_blank"
                                            rel="noreferrer"
                                        >
                                            {m.type === "VOICE" ? "Լսել ձայնը" : "Բացել ֆայլը"}
                                        </a>
                                    ) : null}
                                    <div className="mt-2 text-[10px] text-brand-muted">
                                        {formatDateTime(m.createdAt)}
                                    </div>
                                </div>
                            ))}
                        </div>
                        <div className="border-t border-brand-border bg-brand-navy/80 p-3">
                            <div className="flex flex-wrap gap-2">
                                <input
                                    value={text}
                                    onChange={(e) => {
                                        setText(e.target.value);
                                    }}
                                    className="input-brand min-w-0 flex-1 !mt-0 text-sm"
                                    placeholder="Հաղորդագրություն"
                                />
                                <button
                                    type="button"
                                    className="btn-primary shrink-0 text-xs"
                                    onClick={() => void sendText()}
                                >
                                    Ուղարկել
                                </button>
                                <label className="btn-secondary cursor-pointer text-xs">
                                    Ֆայլ
                                    <input
                                        type="file"
                                        className="hidden"
                                        onChange={(e) => {
                                            const f = e.target.files?.[0];
                                            if (f) {
                                                void onPickFile(f);
                                            }
                                            e.target.value = "";
                                        }}
                                    />
                                </label>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
