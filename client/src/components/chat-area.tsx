import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { User, Search, MoreVertical, Send, Plus, Smile } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Message, User as UserType } from "@/types/chat";
import { apiRequest } from "@/lib/queryClient";
import { cn } from "@/lib/utils";

interface ChatAreaProps {
  selectedUserId: string | null;
  currentUserId: string;
}

export default function ChatArea({ selectedUserId, currentUserId }: ChatAreaProps) {
  const [message, setMessage] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();

  const { data: messages = [] } = useQuery<Message[]>({
    queryKey: ["/api/messages", selectedUserId],
    enabled: !!selectedUserId,
    refetchInterval: 500, // Poll for new messages every 500ms for instant messaging
  });

  const { data: selectedUser } = useQuery<UserType>({
    queryKey: ["/api/users", selectedUserId],
    enabled: false, // We'll get user info from conversations
  });

  const sendMessageMutation = useMutation({
    mutationFn: async (content: string) => {
      const res = await apiRequest("POST", "/api/messages", {
        receiver_id: selectedUserId,
        content,
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/messages", selectedUserId] });
      queryClient.invalidateQueries({ queryKey: ["/api/conversations"] });
      setMessage("");
    },
  });

  const handleSendMessage = () => {
    if (!message.trim() || !selectedUserId) return;
    sendMessageMutation.mutate(message);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const formatTimestamp = (timestamp: string) => {
    return new Date(timestamp).toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  if (!selectedUserId) {
    return (
      <div className="flex-1 flex items-center justify-center bg-whatsapp-chat-bg chat-background min-w-0">
        <div className="text-center text-whatsapp-text-secondary max-w-md px-8">
          <div className="w-32 h-32 bg-whatsapp-green bg-opacity-20 rounded-full flex items-center justify-center mx-auto mb-6">
            <User className="w-16 h-16 text-whatsapp-green" />
          </div>
          <h3 className="text-2xl font-semibold mb-4 text-whatsapp-text">Welcome to ChatFlow</h3>
          <p className="text-lg mb-6">Select a conversation to start messaging</p>
          <p className="text-sm text-whatsapp-text-secondary">
            Search for users above to start a new conversation or continue an existing one.
          </p>
        </div>
      </div>
    );
  }

  // Get selected user info from conversations
  const conversations = queryClient.getQueryData(["/api/conversations"]) as any[];
  const currentConversation = conversations?.find(conv => 
    conv.participant.id === selectedUserId
  );
  const participantName = currentConversation?.participant.username || "Unknown User";
  const participantStatus = currentConversation?.participant.is_online 
    ? "online" 
    : `last seen ${formatTimestamp(currentConversation?.participant.last_seen || "")}`;

  return (
    <div className="flex-1 flex flex-col bg-whatsapp-chat-bg chat-background min-w-0 h-full">
      {/* Chat Header */}
      <div className="bg-whatsapp-bg border-b border-whatsapp-border p-4 flex items-center space-x-3">
        <div className="w-10 h-10 bg-whatsapp-green rounded-full flex items-center justify-center">
          <User className="w-5 h-5 text-white" />
        </div>
        <div className="flex-1">
          <h3 className="font-semibold text-whatsapp-text">{participantName}</h3>
          <p className="text-sm text-whatsapp-text-secondary">{participantStatus}</p>
        </div>
        <div className="flex items-center space-x-2">
          <Button variant="ghost" size="icon" className="hover:bg-gray-100">
            <Search className="w-5 h-5 text-whatsapp-text-secondary" />
          </Button>
          <Button variant="ghost" size="icon" className="hover:bg-gray-100">
            <MoreVertical className="w-5 h-5 text-whatsapp-text-secondary" />
          </Button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 chat-scroll">
        {messages.map((msg) => {
          const isSent = msg.sender_id === currentUserId;
          
          // Debug logging for message attribution
          console.log(`🔍 Message Debug:`, {
            messageId: msg.id,
            senderId: msg.sender_id,
            currentUserId: currentUserId,
            isSent: isSent,
            content: msg.content.substring(0, 30) + '...',
            timestamp: msg.created_at
          });
          
          return (
            <div
              key={msg.id}
              className={cn(
                "flex",
                isSent ? "justify-end" : "items-start space-x-2"
              )}
            >
              <div
                className={cn(
                  "message-bubble p-3 rounded-lg max-w-xs lg:max-w-md",
                  isSent 
                    ? "message-sent" 
                    : "message-received"
                )}
              >
                <p className="text-whatsapp-text">{msg.content}</p>
                <div className="flex items-center justify-end mt-1 space-x-1">
                  <span className="text-xs text-whatsapp-text-secondary">
                    {formatTimestamp(msg.created_at)}
                  </span>
                  {isSent && (
                    <div className="text-whatsapp-blue text-xs">
                      {msg.is_read ? "✓✓" : "✓"}
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* Message Input */}
      <div className="bg-whatsapp-bg border-t border-whatsapp-border p-4">
        <div className="flex items-center space-x-3">
          <Button variant="ghost" size="icon" className="hover:bg-gray-100">
            <Plus className="w-5 h-5 text-whatsapp-text-secondary" />
          </Button>
          <div className="flex-1 relative">
            <Input
              type="text"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Type a message"
              className="pr-12 rounded-full border-whatsapp-border focus:ring-whatsapp-green focus:border-whatsapp-green"
            />
            <Button
              variant="ghost"
              size="icon"
              className="absolute right-1 top-1/2 transform -translate-y-1/2 hover:bg-gray-100"
            >
              <Smile className="w-4 h-4 text-whatsapp-text-secondary" />
            </Button>
          </div>
          <Button
            onClick={handleSendMessage}
            disabled={!message.trim() || sendMessageMutation.isPending}
            className="bg-whatsapp-green hover:bg-whatsapp-green-dark text-white p-3 rounded-full"
          >
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
