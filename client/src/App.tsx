import { useState, useEffect } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "./lib/queryClient";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useQuery } from "@tanstack/react-query";
import Landing from "@/pages/landing";
import Chat from "@/pages/chat";
import AuthModal from "@/components/auth-modal";
import { AuthUser } from "@/types/chat";

function AppContent() {
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  // Check if user is already authenticated
  const { data: userData, isLoading } = useQuery<AuthUser>({
    queryKey: ["/api/me"],
    retry: false,
    staleTime: 0,
  });

  useEffect(() => {
    if (userData) {
      setCurrentUser(userData);
    }
  }, [userData]);

  const handleAuthSuccess = (user: AuthUser) => {
    setCurrentUser(user);
    queryClient.invalidateQueries({ queryKey: ["/api/me"] });
  };

  const handleLogout = () => {
    setCurrentUser(null);
  };

  const showAuthModal = () => {
    setIsAuthModalOpen(true);
  };

  const hideAuthModal = () => {
    setIsAuthModalOpen(false);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-whatsapp-bg">
        <div className="text-center">
          <div className="w-16 h-16 bg-whatsapp-green rounded-full flex items-center justify-center mx-auto mb-4">
            <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
          </div>
          <p className="text-whatsapp-text-secondary">Loading...</p>
        </div>
      </div>
    );
  }

  if (currentUser) {
    return <Chat user={currentUser} onLogout={handleLogout} />;
  }

  return (
    <>
      <Landing onGetStarted={showAuthModal} onSignIn={showAuthModal} />
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={hideAuthModal}
        onAuthSuccess={handleAuthSuccess}
      />
    </>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <AppContent />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
