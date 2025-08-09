import { MessageSquare, Lock, Zap, Users } from "lucide-react";
import { Button } from "@/components/ui/button";

interface LandingProps {
  onGetStarted: () => void;
  onSignIn: () => void;
}

export default function Landing({ onGetStarted, onSignIn }: LandingProps) {
  return (
    <div className="min-h-screen flex flex-col bg-whatsapp-bg">
      {/* Header */}
      <header className="bg-whatsapp-green text-white py-4 px-6 shadow-sm animate-slide-in-left">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <MessageSquare className="w-8 h-8" />
            <h1 className="text-2xl font-semibold">ChatFlow</h1>
          </div>
          <Button
            onClick={onSignIn}
            variant="secondary"
            className="bg-white text-whatsapp-green hover:bg-gray-100 animate-slide-in-right"
          >
            Sign In
          </Button>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1 flex items-center justify-center py-20 px-6">
        <div className="max-w-4xl mx-auto text-center">
          <div className="mb-8">
            <MessageSquare className="w-20 h-20 text-whatsapp-green mb-6 mx-auto animate-scale-in" />
            <h2 className="text-5xl font-light mb-6 text-whatsapp-text animate-fade-in-up animate-delay-200">
              Modern. Secure. Seamless messaging.
            </h2>
            <p className="text-xl text-whatsapp-text-secondary mb-8 max-w-2xl mx-auto animate-fade-in-up animate-delay-400">
              Experience the future of communication with ChatFlow. Beautiful design, real-time messaging, and intuitive user experience.
            </p>
          </div>
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-16 animate-fade-in-up animate-delay-600">
            <Button
              onClick={onGetStarted}
              className="bg-whatsapp-green text-white px-8 py-4 text-lg hover:bg-whatsapp-green-dark transform hover:scale-105 transition-all duration-200"
            >
              Get Started
            </Button>
            <Button
              variant="outline"
              className="border-whatsapp-green text-whatsapp-green px-8 py-4 text-lg hover:bg-whatsapp-green hover:text-white border-2 transform hover:scale-105 transition-all duration-200"
            >
              Learn More
            </Button>
          </div>

          {/* Features Grid */}
          <div className="grid md:grid-cols-3 gap-8 max-w-4xl mx-auto">
            <div className="text-center p-6">
              <Lock className="w-10 h-10 text-whatsapp-green mb-4 mx-auto" />
              <h3 className="text-xl font-semibold mb-3 text-whatsapp-text">Secure</h3>
              <p className="text-whatsapp-text-secondary">
                End-to-end encryption keeps your conversations private and secure.
              </p>
            </div>
            <div className="text-center p-6">
              <Zap className="w-10 h-10 text-whatsapp-green mb-4 mx-auto" />
              <h3 className="text-xl font-semibold mb-3 text-whatsapp-text">Fast</h3>
              <p className="text-whatsapp-text-secondary">
                Real-time messaging with instant delivery and read receipts.
              </p>
            </div>
            <div className="text-center p-6">
              <Users className="w-10 h-10 text-whatsapp-green mb-4 mx-auto" />
              <h3 className="text-xl font-semibold mb-3 text-whatsapp-text">Connected</h3>
              <p className="text-whatsapp-text-secondary">
                Stay connected with your team across all devices.
              </p>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-whatsapp-border py-8 px-6">
        <div className="max-w-6xl mx-auto text-center text-whatsapp-text-secondary">
          <p>&copy; 2024 ChatFlow. Modern messaging for the digital world.</p>
        </div>
      </footer>
    </div>
  );
}
