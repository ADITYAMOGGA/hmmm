import { useState, useEffect } from "react";
import { MessageSquare, User, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { ConversationWithParticipant, AuthUser } from "@/types/chat";
import ChatSidebar from "@/components/chat-sidebar";
import ChatArea from "@/components/chat-area";

interface ChatProps {
  user: AuthUser;
  onLogout: () => void;
}

export default function Chat({ user, onLogout }: ChatProps) {
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const { data: conversations = [] } = useQuery<ConversationWithParticipant[]>({
    queryKey: ["/api/conversations"],
    refetchInterval: 5000, // Refresh conversations every 5 seconds
  });

  const logoutMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/auth/logout");
      return res.json();
    },
    onSuccess: () => {
      queryClient.clear();
      onLogout();
    },
  });

  const handleLogout = () => {
    logoutMutation.mutate();
  };

  const handleConversationSelect = (userId: string) => {
    setSelectedUserId(userId);
  };

  return (
    <div className="min-h-screen bg-whatsapp-bg flex flex-col animate-fade-in">
      {/* App Header */}
      <header className="bg-whatsapp-green text-white py-3 px-4 flex items-center justify-between shadow-sm animate-slide-in-left">
        <div className="flex items-center space-x-3">
          <MessageSquare className="w-6 h-6" />
          <h1 className="text-xl font-semibold">ChatFlow</h1>
        </div>
        <div className="flex items-center space-x-4 animate-slide-in-right">
          <span className="text-sm">{user.username}</span>
          <div className="w-8 h-8 bg-white bg-opacity-20 rounded-full flex items-center justify-center">
            <User className="w-4 h-4" />
          </div>
          <Button
            onClick={handleLogout}
            variant="ghost"
            size="icon"
            className="hover:bg-whatsapp-green-dark text-white transform hover:scale-110 transition-all duration-200"
            disabled={logoutMutation.isPending}
          >
            <LogOut className="w-4 h-4" />
          </Button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        <div className="animate-slide-in-left animate-delay-200 flex-shrink-0">
          <ChatSidebar
            conversations={conversations}
            selectedConversationId={selectedUserId}
            onConversationSelect={handleConversationSelect}
            currentUserId={user.id}
          />
        </div>
        <div className="animate-slide-in-right animate-delay-400 flex-1 min-w-0">
          <ChatArea
            selectedUserId={selectedUserId}
            currentUserId={user.id}
          />
        </div>
      </div>
    </div>
  );
}
