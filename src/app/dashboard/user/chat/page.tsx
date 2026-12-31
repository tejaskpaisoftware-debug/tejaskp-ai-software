"use client";

import { useState, useEffect, useRef } from "react";
import Sidebar from "@/components/Sidebar";
import Header from "@/components/Header";
import { Search, Send, Bell, CheckCheck, MessageSquare } from "lucide-react";

export default function UserChatPage() {
    const [user, setUser] = useState<any>(null);
    const [contacts, setContacts] = useState<any[]>([]);
    const [activeContact, setActiveContact] = useState<any>(null);
    const [messages, setMessages] = useState<any[]>([]);
    const [newMessage, setNewMessage] = useState("");
    const [loading, setLoading] = useState(true);
    const [sending, setSending] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");

    const notificationSound = useRef<HTMLAudioElement | null>(null);
    const lastCheckTime = useRef<number>(Date.now());

    // Initialize notification sound
    useEffect(() => {
        notificationSound.current = new Audio("https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3");
    }, []);

    const requestPermission = () => {
        if ("Notification" in window) {
            Notification.requestPermission().then(permission => {
                if (permission === "granted") {
                    new Notification("Notifications Enabled", { body: "You will catch new messages now!" });
                    notificationSound.current?.play().catch(e => alert("Audio blocked. Please interact with the page first."));
                }
            });
        }
    };

    // Auth Check
    useEffect(() => {
        const userStr = sessionStorage.getItem("currentUser") || sessionStorage.getItem("user") || localStorage.getItem("currentUser");
        if (userStr) {
            const userData = JSON.parse(userStr);
            setUser(userData);
            fetchContacts(userData.id);

            // Poll contacts for real-time updates and notifications
            const interval = setInterval(() => fetchContacts(userData.id), 5000);
            return () => clearInterval(interval);
        } else {
            window.location.href = "/login";
        }
    }, []);

    // Fetch Messages Polling
    useEffect(() => {
        let interval: any;
        if (user && activeContact) {
            fetchMessages(); // Initial fetch
            interval = setInterval(fetchMessages, 3000); // 3s polling
        }
        return () => clearInterval(interval);
    }, [user, activeContact]);

    // Scroll to bottom
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };
    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const fetchContacts = async (userId: string) => {
        try {
            const res = await fetch(`/api/user/chat/contacts?userId=${userId}`);
            const data = await res.json();
            if (data.success) {
                // Check for new messages since last check
                checkForNewMessages(data.contacts, userId);
                setContacts(data.contacts);
            } else if (data.error === "Chat disabled for this user") {
                alert("Chat access is disabled for your account. Please contact Admin.");
                window.location.href = "/dashboard";
            }
        } catch (error) {
            console.error("Failed to load contacts");
        } finally {
            setLoading(false);
        }
    };

    const checkForNewMessages = (updatedContacts: any[], currentUserId: string) => {
        const now = Date.now();
        let hasNewMessage = false;

        updatedContacts.forEach(contact => {
            if (contact.lastMessageTime) {
                const msgTime = new Date(contact.lastMessageTime).getTime();

                // Debug log
                // console.log(`Checking ${contact.name}: MsgTime ${msgTime} > LastCheck ${lastCheckTime.current}?`);

                // If message is newer than last check AND sender is NOT me
                // Buffer of 1000ms to avoid edge cases
                if (msgTime > lastCheckTime.current && contact.lastMessageSenderId !== currentUserId) {
                    hasNewMessage = true;
                    console.log(`[CHAT] New message detected from ${contact.name}`);

                    // Trigger notification
                    if (Notification.permission === "granted") {
                        new Notification(`New message from ${contact.name}`, {
                            body: contact.lastMessage,
                            icon: "/icon.png"
                        });
                    }
                }
            }
        });

        if (hasNewMessage) {
            try {
                // Reset time to 0 to force play logic to run
                if (notificationSound.current) {
                    notificationSound.current.currentTime = 0;
                    notificationSound.current.play().catch(e => console.log("Audio play failed (interaction needed):", e));
                }
            } catch (e) {
                console.error("Sound error", e);
            }
        }

        lastCheckTime.current = now;
    };

    const fetchMessages = async () => {
        if (!user || !activeContact) return;
        try {
            const res = await fetch(`/api/user/chat/messages?userId=${user.id}&contactId=${activeContact.id}`);
            const data = await res.json();
            if (data.success) {
                // Only update if different to avoid flickering (though simple replacement is fine for MVP)
                // Ideally deep compare or only append new, but replacement is safest for sync
                setMessages(data.messages);
            }
        } catch (error) {
            console.error("Failed to load messages");
        }
    };

    const handleSendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newMessage.trim() && !sending) return;

        setSending(true);
        try {
            const res = await fetch('/api/user/chat/messages', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    senderId: user.id,
                    recipientId: activeContact.id,
                    content: newMessage,
                    type: "TEXT"
                })
            });
            const data = await res.json();
            if (data.success) {
                setMessages([...messages, data.message]);
                setNewMessage("");
            } else {
                alert(`Failed to send: ${data.error || "Unknown error"}`);
                console.error("Send error:", data);
            }
        } catch (error) {
            console.error("Failed to send");
        } finally {
            setSending(false);
        }
    };

    const filteredContacts = contacts.filter((c) => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (
            (c.name && c.name.toLowerCase().includes(q)) ||
            (c.designation && c.designation.toLowerCase().includes(q))
        );
    });

    return (
        <div className="flex h-screen bg-[#eae6df] text-[#111b21] font-sans overflow-hidden">
            <Sidebar />

            <div className="flex-1 flex flex-col ml-64 min-w-0">
                <Header title="Internal Chat" />

                <main className="flex-1 flex overflow-hidden p-4">
                    <div className="flex-1 flex bg-white border border-[#d1d7db] rounded-xl shadow-sm overflow-hidden">
                        {/* WhatsApp Contacts Sidebar */}
                        <div className="w-80 md:w-96 border-r border-[#e9edef] bg-white flex flex-col shrink-0">
                            {/* Top Bar */}
                            <div className="px-4 py-3 bg-[#f0f2f5] border-b border-[#e9edef] flex justify-between items-center">
                                <div className="flex items-center gap-2.5">
                                    <div className="w-9 h-9 rounded-full bg-[#00a884] text-white flex items-center justify-center font-bold text-sm">
                                        {user?.name ? user.name.charAt(0).toUpperCase() : "U"}
                                    </div>
                                    <h2 className="text-base font-bold text-[#111b21]">Chats</h2>
                                </div>
                                <button
                                    onClick={requestPermission}
                                    className="flex items-center gap-1 text-[11px] font-semibold bg-white hover:bg-[#e9edef] text-[#54656f] border border-[#d1d7db] px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer"
                                    title="Click to enable sound & notifications"
                                >
                                    <Bell className="w-3.5 h-3.5 text-[#00a884]" />
                                    <span>Alerts</span>
                                </button>
                            </div>

                            {/* Search Bar */}
                            <div className="px-3 py-2 bg-white border-b border-[#e9edef]">
                                <div className="flex items-center gap-2 bg-[#f0f2f5] rounded-lg px-3 py-1.5">
                                    <Search className="w-4 h-4 text-[#54656f] shrink-0" />
                                    <input
                                        type="text"
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        placeholder="Search or start new chat"
                                        className="w-full bg-transparent text-xs text-[#111b21] placeholder-[#667781] focus:outline-none"
                                    />
                                </div>
                            </div>

                            {/* Contacts List */}
                            <div className="flex-1 overflow-y-auto divide-y divide-[#f0f2f5]">
                                {loading ? (
                                    <div className="text-center text-xs text-[#667781] py-8">Loading chats...</div>
                                ) : filteredContacts.length === 0 ? (
                                    <div className="text-center text-xs text-[#667781] py-8">No contacts found.</div>
                                ) : (
                                    filteredContacts.map((contact) => {
                                        const isSelected = activeContact?.id === contact.id;
                                        return (
                                            <button
                                                key={contact.id}
                                                onClick={() => setActiveContact(contact)}
                                                className={`w-full flex items-center gap-3 px-3.5 py-3 transition-colors cursor-pointer ${
                                                    isSelected ? "bg-[#f0f2f5]" : "bg-white hover:bg-[#f5f6f6]"
                                                }`}
                                            >
                                                <div className="relative shrink-0">
                                                    <div className="w-11 h-11 rounded-full bg-[#dfe5e7] text-[#54656f] flex items-center justify-center font-bold uppercase text-sm">
                                                        {contact.name.charAt(0)}
                                                    </div>
                                                    {contact.isOnline && (
                                                        <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-[#25d366] ring-2 ring-white" />
                                                    )}
                                                </div>
                                                <div className="text-left flex-1 min-w-0">
                                                    <div className="flex justify-between items-center mb-0.5 gap-2">
                                                        <div className="font-semibold text-sm truncate text-[#111b21]">
                                                            {contact.name}
                                                        </div>
                                                        {contact.lastMessageTime && (
                                                            <span className="text-[11px] text-[#667781] shrink-0">
                                                                {new Date(contact.lastMessageTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                                                            </span>
                                                        )}
                                                    </div>

                                                    <div className="text-xs text-[#667781] truncate">
                                                        {contact.lastMessage || <span className="italic text-[#8696a0]">No messages yet</span>}
                                                    </div>
                                                </div>
                                            </button>
                                        );
                                    })
                                )}
                            </div>
                        </div>

                        {/* WhatsApp Chat Area */}
                        <div className="flex-1 flex flex-col relative overflow-hidden bg-[#efeae2]">
                            {activeContact ? (
                                <>
                                    {/* Chat Header */}
                                    <div className="px-4 py-3 bg-[#f0f2f5] border-b border-[#e9edef] flex items-center gap-3 z-10">
                                        <div className="relative shrink-0">
                                            <div className="w-10 h-10 rounded-full bg-[#00a884] text-white flex items-center justify-center font-bold text-sm">
                                                {activeContact.name.charAt(0)}
                                            </div>
                                            {activeContact.isOnline && (
                                                <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-[#25d366] ring-2 ring-[#f0f2f5]" />
                                            )}
                                        </div>
                                        <div className="min-w-0">
                                            <h3 className="font-semibold text-sm text-[#111b21] truncate">{activeContact.name}</h3>
                                            <div className="text-xs flex items-center gap-1.5 text-[#667781]">
                                                <span className={activeContact.isOnline ? "text-[#00a884] font-medium" : "text-[#667781]"}>
                                                    {activeContact.isOnline ? "online" : "offline"}
                                                </span>
                                                {activeContact.designation && (
                                                    <>
                                                        <span>•</span>
                                                        <span className="uppercase text-[10px] tracking-wide">{activeContact.designation}</span>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Messages */}
                                    <div
                                        className="flex-1 overflow-y-auto px-6 py-4 space-y-2"
                                        style={{
                                            backgroundImage:
                                                "radial-gradient(rgba(17, 27, 33, 0.06) 1px, transparent 1px)",
                                            backgroundSize: "20px 20px",
                                        }}
                                    >
                                        {messages.length === 0 ? (
                                            <div className="h-full flex flex-col items-center justify-center gap-2">
                                                <div className="bg-[#fff5c4] text-[#54656f] text-xs px-3.5 py-2 rounded-lg shadow-2xs border border-[#f0e6b2]">
                                                    Say hello to start your conversation with {activeContact.name}!
                                                </div>
                                            </div>
                                        ) : (
                                            messages.map((msg) => {
                                                const isMe = msg.senderId === user.id;
                                                return (
                                                    <div key={msg.id} className={`flex ${isMe ? "justify-end" : "justify-start"}`}>
                                                        <div
                                                            className={`max-w-[72%] px-3 py-2 rounded-lg shadow-2xs ${
                                                                isMe
                                                                    ? "bg-[#d9fdd3] text-[#111b21] rounded-tr-none"
                                                                    : "bg-white text-[#111b21] rounded-tl-none"
                                                            }`}
                                                        >
                                                            <p className="text-[13.5px] leading-snug whitespace-pre-wrap break-words">
                                                                {msg.content}
                                                            </p>
                                                            <div className="flex items-center justify-end gap-1 mt-1">
                                                                <span className="text-[10px] text-[#667781]">
                                                                    {new Date(msg.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                                                                </span>
                                                                {isMe && <CheckCheck className="w-3.5 h-3.5 text-[#53bdeb]" />}
                                                            </div>
                                                        </div>
                                                    </div>
                                                );
                                            })
                                        )}
                                        <div ref={messagesEndRef} />
                                    </div>

                                    {/* Input Area */}
                                    <div className="px-4 py-2.5 bg-[#f0f2f5] border-t border-[#e9edef]">
                                        <form onSubmit={handleSendMessage} className="flex items-center gap-2.5">
                                            <input
                                                type="text"
                                                value={newMessage}
                                                onChange={(e) => setNewMessage(e.target.value)}
                                                placeholder="Type a message"
                                                className="flex-1 bg-white border border-[#e9edef] rounded-full px-4 py-2.5 text-sm text-[#111b21] placeholder-[#667781] focus:outline-none focus:border-[#00a884] transition-colors"
                                            />
                                            <button
                                                type="submit"
                                                disabled={!newMessage.trim() || sending}
                                                className="w-10 h-10 rounded-full bg-[#00a884] hover:bg-[#008f72] disabled:bg-[#8696a0] text-white flex items-center justify-center transition-colors shrink-0 cursor-pointer disabled:cursor-not-allowed"
                                                title="Send message"
                                            >
                                                <Send className="w-4 h-4" />
                                            </button>
                                        </form>
                                    </div>
                                </>
                            ) : (
                                <div className="flex-1 flex flex-col items-center justify-center bg-[#f0f2f5] border-b-[6px] border-[#00a884] px-6 text-center">
                                    <div className="w-20 h-20 rounded-full bg-[#d9fdd3] text-[#00a884] flex items-center justify-center mb-5 shadow-xs">
                                        <MessageSquare className="w-10 h-10" />
                                    </div>
                                    <h3 className="text-2xl font-light text-[#41525d] mb-2">TejasKP Internal Chat</h3>
                                    <p className="text-sm text-[#667781] max-w-sm">
                                        Select a contact from the left sidebar to send and receive messages in real time.
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>
                </main>
            </div>
        </div>
    );
}
