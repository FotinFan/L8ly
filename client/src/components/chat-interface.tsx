import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { logout } from "@/lib/auth";
import { apiRequest } from "@/lib/queryClient";
import { socketManager } from "@/lib/socket";
import type { User, Message } from "@shared/schema";
import AdminPanel from "./admin-panel";

interface ChatInterfaceProps {
  user: User;
}

export default function ChatInterface({ user }: ChatInterfaceProps) {
  const [messageText, setMessageText] = useState("");
  const [showAdminPanel, setShowAdminPanel] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Initial fetch of messages (no polling)
  const { data: initialMessages = [] } = useQuery({
    queryKey: ["/api/messages"],
    queryFn: async () => {
      const res = await apiRequest("GET", "/api/messages");
      return res.json() as Promise<Message[]>;
    },
    refetchOnWindowFocus: false,
    refetchInterval: false,
  });

  // Set initial messages when they load
  useEffect(() => {
    if (initialMessages.length > 0) {
      setMessages(initialMessages);
    }
  }, [initialMessages]);

  // Setup WebSocket connection and listeners
  useEffect(() => {
    socketManager.connect();
    
    // Check connection status
    const checkConnection = () => {
      setIsConnected(socketManager.isConnected());
    };
    
    const interval = setInterval(checkConnection, 1000);
    checkConnection(); // Initial check

    const unsubscribe = socketManager.onMessage((newMessage: Message) => {
      setMessages(prev => [...prev, newMessage]);
    });

    return () => {
      clearInterval(interval);
      unsubscribe();
      socketManager.disconnect();
    };
  }, []);

  const logoutMutation = useMutation({
    mutationFn: logout,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Logout failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const sendMessageMutation = useMutation({
    mutationFn: async (text: string) => {
      const res = await apiRequest("POST", "/api/messages", { text });
      return res.json();
    },
    onSuccess: () => {
      setMessageText("");
      // No need to invalidate queries - WebSocket will handle real-time updates
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to send message",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (messageText.trim()) {
      sendMessageMutation.mutate(messageText.trim());
    }
  };

  const handleLogout = () => {
    logoutMutation.mutate();
  };

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const formatTime = (timestamp: string) => {
    return new Date(timestamp).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="flex flex-col h-screen bg-black">
      {/* Header */}
      <header className="bg-l8ly-dark border-b border-l8ly-grey p-4 flex justify-between items-center">
        <div className="flex items-center space-x-3">
          <div className={`w-3 h-3 rounded-full ${isConnected ? 'bg-l8ly-green animate-pulse' : 'bg-red-500'}`} />
          <h1 className="text-2xl font-semibold text-l8ly-green">L8ly</h1>
          <span className="text-l8ly-light-grey text-sm">
            {isConnected ? 'Live Chat' : 'Connecting...'}
          </span>
        </div>
        <div className="flex items-center space-x-4">
          <span className="text-l8ly-light-grey text-sm" data-testid="text-current-user">
            @{user.username}
          </span>
          {user.role === "admin" && (
            <Button
              onClick={() => setShowAdminPanel(true)}
              className="bg-l8ly-grey hover:bg-l8ly-light-grey text-white px-3 py-1 text-sm"
              data-testid="button-admin-panel"
            >
              Admin
            </Button>
          )}
          <Button
            onClick={handleLogout}
            className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 text-sm"
            data-testid="button-logout"
          >
            Logout
          </Button>
        </div>
      </header>

      {/* Messages Area */}
      <div className="flex-1 p-4 overflow-y-auto message-area" data-testid="messages-container">
        <div className="space-y-3">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`message-bubble p-3 bg-l8ly-grey rounded-lg border-l-4 ${
                message.isAdmin ? "border-l8ly-green" : "border-l8ly-light-grey"
              }`}
              data-testid={`message-${message.id}`}
            >
              <div className="flex justify-between items-start mb-1">
                <span
                  className={`font-medium ${
                    message.isAdmin ? "text-l8ly-green" : "text-white"
                  }`}
                  data-testid={`text-username-${message.id}`}
                >
                  {message.username}
                  {message.isAdmin && " (Admin)"}
                </span>
                <span className="text-xs text-l8ly-light-grey" data-testid={`text-timestamp-${message.id}`}>
                  {formatTime(message.timestamp)}
                </span>
              </div>
              <p className="text-gray-200" data-testid={`text-message-${message.id}`}>
                {message.text}
              </p>
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Message Input */}
      <div className="bg-l8ly-dark border-t border-l8ly-grey p-4">
        <form onSubmit={handleSubmit} className="flex space-x-3">
          <Input
            value={messageText}
            onChange={(e) => setMessageText(e.target.value)}
            placeholder="Type a message..."
            className="flex-1 bg-l8ly-grey border-l8ly-light-grey text-white placeholder:text-gray-400 focus:border-l8ly-green"
            disabled={sendMessageMutation.isPending}
            data-testid="input-message"
          />
          <Button
            type="submit"
            className="bg-l8ly-green hover:bg-green-600 text-black font-medium px-6"
            disabled={sendMessageMutation.isPending || !messageText.trim()}
            data-testid="button-send"
          >
            Send
          </Button>
        </form>
      </div>

      {/* Admin Panel */}
      {showAdminPanel && (
        <AdminPanel
          isOpen={showAdminPanel}
          onClose={() => setShowAdminPanel(false)}
        />
      )}
    </div>
  );
}
