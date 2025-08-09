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
    <div className="min-h-screen bg-whatsapp-bg flex flex-col">
      {/* App Header */}
      <header className="bg-gradient-to-r from-whatsapp-green to-whatsapp-blue text-white py-3 px-4 flex items-center justify-between shadow-lg">
        <div className="flex items-center space-x-3">
          <MessageSquare className="w-6 h-6" />
          <h1 className="text-xl font-semibold">ChatFlow</h1>
        </div>
        <div className="flex items-center space-x-4">
          <span className="text-sm">{user.username}</span>
          <div className="w-8 h-8 bg-white bg-opacity-20 rounded-full flex items-center justify-center">
            <User className="w-4 h-4" />
          </div>
          <Button
            onClick={handleLogout}
            variant="ghost"
            size="icon"
            className="hover:bg-whatsapp-green-dark text-white"
            disabled={logoutMutation.isPending}
          >
            <LogOut className="w-4 h-4" />
          </Button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        <ChatSidebar
          conversations={conversations}
          selectedConversationId={selectedUserId}
          onConversationSelect={handleConversationSelect}
          currentUserId={user.id}
        />
        <ChatArea
          selectedUserId={selectedUserId}
          currentUserId={user.id}
        />
      </div>
    </div>
  );
}
