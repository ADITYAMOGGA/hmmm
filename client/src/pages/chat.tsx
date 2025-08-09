import { useState, useEffect } from "react";
import { MessageSquare, User, LogOut, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { ConversationWithParticipant, AuthUser } from "@/types/chat";
import ChatSidebar from "@/components/chat-sidebar";
import ChatArea from "@/components/chat-area";
import SettingsPage from "./settings";

interface ChatProps {
  user: AuthUser;
  onLogout: () => void;
}

export default function Chat({ user, onLogout }: ChatProps) {
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const queryClient = useQueryClient();

  // Fetch unread notification count for badge with real-time polling
  const { data: unreadCount } = useQuery<{ count: number }>({
    queryKey: ["/api/notifications/unread-count"],
    refetchInterval: 2000, // Check every 2 seconds for real-time updates
    refetchIntervalInBackground: true,
  });

  // Fetch friend requests count for real-time badge
  const { data: friendRequestCount } = useQuery<number>({
    queryKey: ["/api/friends/requests/count"],
    refetchInterval: 2000, // Check every 2 seconds for real-time updates
    refetchIntervalInBackground: true,
  });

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

  const handleOpenSettings = () => {
    setShowSettings(true);
  };

  const handleCloseSettings = () => {
    setShowSettings(false);
  };

  // Show settings page if requested
  if (showSettings) {
    return (
      <SettingsPage 
        user={user as any} 
        onBack={handleCloseSettings}
      />
    );
  }

  return (
    <div className="min-h-screen bg-whatsapp-bg flex flex-col animate-fade-in">
      {/* App Header */}
      <header className="bg-whatsapp-green text-white py-3 px-4 flex items-center justify-between shadow-sm animate-slide-in-left">
        <div className="flex items-center space-x-3">
          <MessageSquare className="w-6 h-6" />
          <h1 className="text-xl font-semibold">ChatFlow</h1>
        </div>
        <div className="flex items-center space-x-4 animate-slide-in-right">
          <div 
            className="relative flex items-center gap-2 px-3 py-1 rounded-full bg-white bg-opacity-20 hover:bg-opacity-30 cursor-pointer transition-colors"
            onClick={handleOpenSettings}
            title="Profile & Settings"
          >
            <div className="w-8 h-8 bg-white bg-opacity-30 rounded-full flex items-center justify-center">
              <User className="w-4 h-4" />
            </div>
            <span className="text-sm font-medium">{user.username}</span>
            {((unreadCount && unreadCount.count > 0) || (friendRequestCount && friendRequestCount > 0)) && (
              <div className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center">
                <span className="text-xs text-white font-bold">
                  {((unreadCount?.count || 0) + (friendRequestCount || 0)) > 9 ? "9+" : (unreadCount?.count || 0) + (friendRequestCount || 0)}
                </span>
              </div>
            )}
          </div>
          <Button
            onClick={handleLogout}
            variant="ghost"
            size="icon"
            className="hover:bg-whatsapp-green-dark text-white transform hover:scale-110 transition-all duration-200"
            disabled={logoutMutation.isPending}
            title="Logout"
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
