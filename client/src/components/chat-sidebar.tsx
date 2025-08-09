import { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Search, User } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { ConversationWithParticipant, User as UserType } from "@/types/chat";
import { cn } from "@/lib/utils";

interface ChatSidebarProps {
  conversations: ConversationWithParticipant[];
  selectedConversationId: string | null;
  onConversationSelect: (userId: string) => void;
  currentUserId: string;
}

export default function ChatSidebar({
  conversations,
  selectedConversationId,
  onConversationSelect,
  currentUserId,
}: ChatSidebarProps) {
  const [searchQuery, setSearchQuery] = useState("");

  const { data: searchResults = [] } = useQuery<UserType[]>({
    queryKey: ["/api/users/search", { q: searchQuery }],
    enabled: searchQuery.length > 0,
  });

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const hours = diff / (1000 * 60 * 60);
    
    if (hours < 24) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } else if (hours < 24 * 7) {
      return date.toLocaleDateString([], { weekday: 'short' });
    } else {
      return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
    }
  };

  const displayItems = searchQuery 
    ? searchResults.map(user => ({
        id: user.id,
        participant: user,
        last_message: undefined,
        updated_at: new Date().toISOString(),
        unread_count: 0
      }))
    : conversations;

  return (
    <div className="w-full md:w-96 lg:w-80 xl:w-96 bg-white border-r border-whatsapp-border flex flex-col h-full min-w-0">
      {/* Search */}
      <div className="p-4 border-b border-whatsapp-border bg-white">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-whatsapp-text-secondary w-4 h-4" />
          <Input
            type="text"
            placeholder="Search or start new chat"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 py-3 border-whatsapp-border focus:ring-whatsapp-green focus:border-whatsapp-green rounded-lg"
          />
        </div>
      </div>

      {/* Chat List */}
      <div className="flex-1 overflow-y-auto chat-scroll">
        {displayItems.length === 0 ? (
          <div className="p-8 text-center text-whatsapp-text-secondary">
            <div className="mb-4">
              <Search className="w-12 h-12 mx-auto mb-3 text-whatsapp-text-secondary opacity-50" />
            </div>
            <h4 className="font-medium mb-2 text-whatsapp-text">
              {searchQuery ? "No users found" : "No conversations yet"}
            </h4>
            <p className="text-sm">
              {searchQuery 
                ? "Try searching for a different username" 
                : "Search for users above to start your first conversation"
              }
            </p>
          </div>
        ) : (
          displayItems.map((item) => (
            <div
              key={item.id}
              onClick={() => onConversationSelect(item.participant.id)}
              className={cn(
                "p-4 border-b border-whatsapp-border hover:bg-gray-50 cursor-pointer transition-colors",
                selectedConversationId === item.participant.id && "bg-whatsapp-bg"
              )}
            >
              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 bg-whatsapp-green rounded-full flex items-center justify-center">
                  <User className="w-6 h-6 text-white" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <h3 className="font-semibold truncate text-whatsapp-text">
                      {item.participant.username}
                    </h3>
                    {item.last_message && (
                      <span className="text-xs text-whatsapp-text-secondary">
                        {formatTimestamp(item.last_message.created_at)}
                      </span>
                    )}
                  </div>
                  {item.last_message && (
                    <p className="text-sm text-whatsapp-text-secondary truncate">
                      {item.last_message.content}
                    </p>
                  )}
                  {!item.last_message && searchQuery && (
                    <p className="text-sm text-whatsapp-text-secondary">
                      {item.participant.is_online ? "online" : `last seen ${formatTimestamp(item.participant.last_seen)}`}
                    </p>
                  )}
                </div>
                {item.unread_count > 0 && (
                  <div className="w-5 h-5 bg-whatsapp-green rounded-full flex items-center justify-center">
                    <span className="text-white text-xs">
                      {item.unread_count}
                    </span>
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
