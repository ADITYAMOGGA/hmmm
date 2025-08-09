import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { 
  ArrowLeft, 
  User, 
  Settings as SettingsIcon, 
  Shield, 
  Bell, 
  Palette, 
  Moon, 
  Sun, 
  Globe, 
  Download,
  Eye,
  Volume2,
  MessageSquare,
  UserX,
  Trash2,
  Camera
} from "lucide-react";
import type { UserProfile, UserPreferences, User as DbUser, FriendRequest, Notification } from "@shared/schema";

interface SettingsProps {
  user: DbUser;
  onBack: () => void;
}

export default function Settings({ user, onBack }: SettingsProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [activeSection, setActiveSection] = useState("profile");
  const [processedRequests, setProcessedRequests] = useState<{[key: string]: 'accepted' | 'rejected'}>({});

  // Fetch user profile
  const { data: profile, isLoading: profileLoading } = useQuery<UserProfile>({
    queryKey: ["/api/profile"],
  });

  // Fetch user preferences
  const { data: preferences, isLoading: preferencesLoading } = useQuery<UserPreferences>({
    queryKey: ["/api/preferences"],
  });

  // Fetch blocked users
  const { data: blockedUsers, isLoading: blockedLoading } = useQuery<DbUser[]>({
    queryKey: ["/api/blocked"],
  });

  // Fetch friend requests with real-time polling
  const { data: friendRequests, isLoading: friendRequestsLoading } = useQuery<FriendRequest[]>({
    queryKey: ["/api/friends/requests"],
    refetchInterval: 2000, // Poll every 2 seconds for real-time updates
    refetchIntervalInBackground: true,
  });

  // Fetch notifications with real-time polling
  const { data: notifications, isLoading: notificationsLoading } = useQuery<Notification[]>({
    queryKey: ["/api/notifications"],
    refetchInterval: 3000, // Poll every 3 seconds for notifications
    refetchIntervalInBackground: true,
  });

  // Fetch friends with periodic refresh
  const { data: friends, isLoading: friendsLoading } = useQuery<DbUser[]>({
    queryKey: ["/api/friends"],
    refetchInterval: 5000, // Poll every 5 seconds for friends list updates
    refetchIntervalInBackground: true,
  });

  // Update profile mutation
  const updateProfileMutation = useMutation({
    mutationFn: async (data: Partial<UserProfile>) => {
      const response = await fetch("/api/profile", {
        method: "PUT",
        body: JSON.stringify(data),
        headers: { "Content-Type": "application/json" },
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/profile"] });
      toast({ title: "Profile updated successfully" });
    },
    onError: () => {
      toast({ title: "Failed to update profile", variant: "destructive" });
    },
  });

  // Update preferences mutation
  const updatePreferencesMutation = useMutation({
    mutationFn: async (data: Partial<UserPreferences>) => {
      const response = await fetch("/api/preferences", {
        method: "PUT",
        body: JSON.stringify(data),
        headers: { "Content-Type": "application/json" },
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/preferences"] });
      toast({ title: "Preferences updated successfully" });
    },
    onError: () => {
      toast({ title: "Failed to update preferences", variant: "destructive" });
    },
  });

  // Unblock user mutation
  const unblockUserMutation = useMutation({
    mutationFn: async (userId: string) => {
      const response = await fetch(`/api/block/${userId}`, {
        method: "DELETE",
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/blocked"] });
      toast({ title: "User unblocked successfully" });
    },
    onError: () => {
      toast({ title: "Failed to unblock user", variant: "destructive" });
    },
  });

  const [profileForm, setProfileForm] = useState({
    display_name: "",
    bio: "",
    phone: "",
    email: "",
    location: "",
  });

  const [friendRequestForm, setFriendRequestForm] = useState({
    receiverId: "",
    message: "",
  });

  useEffect(() => {
    if (profile) {
      setProfileForm({
        display_name: profile.display_name || "",
        bio: profile.bio || "",
        phone: profile.phone || "",
        email: profile.email || "",
        location: profile.location || "",
      });
    }
  }, [profile]);

  const handleProfileSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfileMutation.mutate(profileForm);
  };

  const handlePreferenceChange = (key: keyof UserPreferences, value: any) => {
    updatePreferencesMutation.mutate({ [key]: value });
  };

  const handleUnblockUser = (userId: string) => {
    unblockUserMutation.mutate(userId);
  };

  // Send friend request mutation
  const sendFriendRequestMutation = useMutation({
    mutationFn: async (data: { receiver_id: string; message?: string }) => {
      const response = await fetch("/api/friends/request", {
        method: "POST",
        body: JSON.stringify(data),
        headers: { "Content-Type": "application/json" },
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/friends/requests"] });
      queryClient.invalidateQueries({ queryKey: ["/api/friends/requests/count"] });
      queryClient.invalidateQueries({ queryKey: ["/api/notifications"] });
      setFriendRequestForm({ receiverId: "", message: "" });
      toast({ title: "Friend request sent successfully" });
    },
    onError: (error: any) => {
      toast({ title: error.message || "Failed to send friend request", variant: "destructive" });
    },
  });

  // Respond to friend request mutation
  const respondToFriendRequestMutation = useMutation({
    mutationFn: async ({ requestId, accept }: { requestId: string; accept: boolean }) => {
      console.log(`🔄 Sending ${accept ? 'accept' : 'reject'} request for ID: ${requestId}`);
      
      const response = await fetch(`/api/friends/request/${requestId}`, {
        method: "PUT",
        body: JSON.stringify({ accept }),
        headers: { "Content-Type": "application/json" },
      });
      
      console.log(`📡 Response status: ${response.status}`);
      
      if (!response.ok) {
        const errorData = await response.text();
        console.error(`❌ Request failed: ${response.status} - ${errorData}`);
        throw new Error(`Request failed: ${response.status}`);
      }
      
      const result = await response.json();
      console.log(`✅ Request successful:`, result);
      return result;
    },
    onSuccess: (data, variables) => {
      console.log(`🎉 Friend request ${variables.accept ? 'accepted' : 'rejected'} successfully`);
      queryClient.invalidateQueries({ queryKey: ["/api/friends/requests"] });
      queryClient.invalidateQueries({ queryKey: ["/api/friends/requests/count"] });
      queryClient.invalidateQueries({ queryKey: ["/api/friends"] });
      queryClient.invalidateQueries({ queryKey: ["/api/conversations"] });
      queryClient.invalidateQueries({ queryKey: ["/api/notifications"] });
      queryClient.invalidateQueries({ queryKey: ["/api/notifications/unread-count"] });
      toast({ title: `Friend request ${variables.accept ? 'accepted' : 'rejected'}` });
    },
    onError: (error: any, variables) => {
      console.error(`💥 Failed to ${variables.accept ? 'accept' : 'reject'} friend request:`, error);
      toast({ title: `Failed to ${variables.accept ? 'accept' : 'reject'} friend request`, variant: "destructive" });
    },
  });

  // Mark notification as read mutation
  const markNotificationAsReadMutation = useMutation({
    mutationFn: async (notificationId: string) => {
      const response = await fetch(`/api/notifications/${notificationId}/read`, {
        method: "PUT",
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/notifications"] });
    },
  });

  const handleSendFriendRequest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!friendRequestForm.receiverId.trim()) return;
    
    sendFriendRequestMutation.mutate({
      receiver_id: friendRequestForm.receiverId.trim(),
      message: friendRequestForm.message.trim() || undefined,
    });
  };

  const handleRespondToFriendRequest = (requestId: string, accept: boolean) => {
    // Update UI immediately to show feedback
    setProcessedRequests(prev => ({ ...prev, [requestId]: accept ? 'accepted' : 'rejected' }));
    respondToFriendRequestMutation.mutate({ requestId, accept });
  };

  const handleMarkNotificationAsRead = (notificationId: string) => {
    markNotificationAsReadMutation.mutate(notificationId);
  };

  if (profileLoading || preferencesLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-purple-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
          </div>
          <p className="text-gray-600 dark:text-gray-300">Loading settings...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50 dark:from-gray-900 dark:to-gray-800">
      <div className="container mx-auto px-4 py-6 max-w-4xl">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <Button variant="ghost" size="icon" onClick={onBack} className="hover:bg-purple-100 dark:hover:bg-purple-900">
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Settings</h1>
            <p className="text-gray-600 dark:text-gray-300">Manage your account and preferences</p>
          </div>
        </div>

        {/* Side Navigation Layout */}
        <div className="flex gap-8 min-h-[600px]">
          {/* Left Sidebar Navigation */}
          <div className="w-64 flex-shrink-0">
            <nav className="space-y-2">
              <button
                onClick={() => setActiveSection("profile")}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left transition-colors ${
                  activeSection === "profile"
                    ? "bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300"
                    : "hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300"
                }`}
              >
                <User className="h-5 w-5" />
                <span className="font-medium">Profile</span>
              </button>
              <button
                onClick={() => setActiveSection("preferences")}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left transition-colors ${
                  activeSection === "preferences"
                    ? "bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300"
                    : "hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300"
                }`}
              >
                <SettingsIcon className="h-5 w-5" />
                <span className="font-medium">Preferences</span>
              </button>
              <button
                onClick={() => setActiveSection("privacy")}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left transition-colors ${
                  activeSection === "privacy"
                    ? "bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300"
                    : "hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300"
                }`}
              >
                <Shield className="h-5 w-5" />
                <span className="font-medium">Privacy</span>
              </button>
              <button
                onClick={() => setActiveSection("friends")}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left transition-colors ${
                  activeSection === "friends"
                    ? "bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300"
                    : "hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300"
                }`}
              >
                <User className="h-5 w-5" />
                <span className="font-medium">Add Friends</span>
              </button>
              <button
                onClick={() => setActiveSection("notifications")}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left transition-colors ${
                  activeSection === "notifications"
                    ? "bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300"
                    : "hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300"
                }`}
              >
                <Bell className="h-5 w-5" />
                <span className="font-medium">Notifications</span>
              </button>
              <button
                onClick={() => setActiveSection("blocked")}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left transition-colors ${
                  activeSection === "blocked"
                    ? "bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300"
                    : "hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300"
                }`}
              >
                <UserX className="h-5 w-5" />
                <span className="font-medium">Blocked Users</span>
              </button>
            </nav>
          </div>

          {/* Right Content Area */}
          <div className="flex-1">

            {/* Profile Section */}
            {activeSection === "profile" && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="h-5 w-5" />
                  Profile Information
                </CardTitle>
                <CardDescription>
                  Update your personal information and profile details
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleProfileSubmit} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="username">Username</Label>
                      <Input 
                        id="username" 
                        value={user.username} 
                        disabled 
                        className="bg-gray-100 dark:bg-gray-800"
                      />
                      <p className="text-xs text-gray-500">Username cannot be changed</p>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="user_id">User ID</Label>
                      <div className="flex gap-2">
                        <Input 
                          id="user_id" 
                          value={user.id} 
                          disabled 
                          className="bg-gray-100 dark:bg-gray-800 font-mono text-xs"
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            navigator.clipboard.writeText(user.id);
                            toast({ title: "User ID copied to clipboard" });
                          }}
                        >
                          Copy
                        </Button>
                      </div>
                      <p className="text-xs text-gray-500">Share this ID with friends to connect</p>
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="display_name">Display Name</Label>
                    <Input
                      id="display_name"
                      value={profileForm.display_name}
                      onChange={(e) => setProfileForm(prev => ({ ...prev, display_name: e.target.value }))}
                      placeholder="Your display name"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="bio">Bio</Label>
                    <Textarea
                      id="bio"
                      value={profileForm.bio}
                      onChange={(e) => setProfileForm(prev => ({ ...prev, bio: e.target.value }))}
                      placeholder="Tell others about yourself"
                      rows={3}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="email">Email</Label>
                      <Input
                        id="email"
                        type="email"
                        value={profileForm.email}
                        onChange={(e) => setProfileForm(prev => ({ ...prev, email: e.target.value }))}
                        placeholder="your@email.com"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="phone">Phone</Label>
                      <Input
                        id="phone"
                        value={profileForm.phone}
                        onChange={(e) => setProfileForm(prev => ({ ...prev, phone: e.target.value }))}
                        placeholder="+1 (555) 123-4567"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="location">Location</Label>
                    <Input
                      id="location"
                      value={profileForm.location}
                      onChange={(e) => setProfileForm(prev => ({ ...prev, location: e.target.value }))}
                      placeholder="City, Country"
                    />
                  </div>

                  <Button 
                    type="submit" 
                    disabled={updateProfileMutation.isPending}
                    className="w-full"
                  >
                    {updateProfileMutation.isPending ? "Updating..." : "Update Profile"}
                  </Button>
                </form>
              </CardContent>
            </Card>
            )}

            {/* Preferences Section */}
            {activeSection === "preferences" && (
              <div className="space-y-6">
            {/* Theme Settings */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Palette className="h-5 w-5" />
                  Appearance
                </CardTitle>
                <CardDescription>
                  Customize the look and feel of the application
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Theme</Label>
                    <p className="text-sm text-gray-500">Choose your preferred theme</p>
                  </div>
                  <Select 
                    value={preferences?.theme || "light"} 
                    onValueChange={(value) => handlePreferenceChange("theme", value)}
                  >
                    <SelectTrigger className="w-32">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="light">
                        <div className="flex items-center gap-2">
                          <Sun className="h-4 w-4" />
                          Light
                        </div>
                      </SelectItem>
                      <SelectItem value="dark">
                        <div className="flex items-center gap-2">
                          <Moon className="h-4 w-4" />
                          Dark
                        </div>
                      </SelectItem>
                      <SelectItem value="auto">Auto</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Font Size</Label>
                    <p className="text-sm text-gray-500">Adjust text size for better readability</p>
                  </div>
                  <Select 
                    value={preferences?.font_size || "medium"} 
                    onValueChange={(value) => handlePreferenceChange("font_size", value)}
                  >
                    <SelectTrigger className="w-32">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="small">Small</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="large">Large</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>

            {/* Notification Settings */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Bell className="h-5 w-5" />
                  Notifications
                </CardTitle>
                <CardDescription>
                  Control when and how you receive notifications
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Enable Notifications</Label>
                    <p className="text-sm text-gray-500">Receive notifications for app events</p>
                  </div>
                  <Switch 
                    checked={preferences?.notifications_enabled || false}
                    onCheckedChange={(checked) => handlePreferenceChange("notifications_enabled", checked)}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Message Notifications</Label>
                    <p className="text-sm text-gray-500">Get notified when you receive messages</p>
                  </div>
                  <Switch 
                    checked={preferences?.message_notifications || false}
                    onCheckedChange={(checked) => handlePreferenceChange("message_notifications", checked)}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Sound Enabled</Label>
                    <p className="text-sm text-gray-500">Play sounds for notifications</p>
                  </div>
                  <Switch 
                    checked={preferences?.sound_enabled || false}
                    onCheckedChange={(checked) => handlePreferenceChange("sound_enabled", checked)}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Media Settings */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Download className="h-5 w-5" />
                  Media & Downloads
                </CardTitle>
                <CardDescription>
                  Control automatic media downloads
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Auto-download Photos</Label>
                    <p className="text-sm text-gray-500">Automatically download photos</p>
                  </div>
                  <Switch 
                    checked={preferences?.auto_download_photos || false}
                    onCheckedChange={(checked) => handlePreferenceChange("auto_download_photos", checked)}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Auto-download Videos</Label>
                    <p className="text-sm text-gray-500">Automatically download videos</p>
                  </div>
                  <Switch 
                    checked={preferences?.auto_download_videos || false}
                    onCheckedChange={(checked) => handlePreferenceChange("auto_download_videos", checked)}
                  />
                </div>
              </CardContent>
            </Card>
              </div>
            )}

            {/* Privacy Section */}
            {activeSection === "privacy" && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-5 w-5" />
                  Privacy Settings
                </CardTitle>
                <CardDescription>
                  Control who can see your information and activity
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Read Receipts</Label>
                    <p className="text-sm text-gray-500">Let others know when you've read their messages</p>
                  </div>
                  <Switch 
                    checked={preferences?.read_receipts || false}
                    onCheckedChange={(checked) => handlePreferenceChange("read_receipts", checked)}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Last Seen Privacy</Label>
                    <p className="text-sm text-gray-500">Who can see when you were last online</p>
                  </div>
                  <Select 
                    value={preferences?.last_seen_privacy || "everyone"} 
                    onValueChange={(value) => handlePreferenceChange("last_seen_privacy", value)}
                  >
                    <SelectTrigger className="w-40">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="everyone">Everyone</SelectItem>
                      <SelectItem value="contacts">Contacts Only</SelectItem>
                      <SelectItem value="nobody">Nobody</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Profile Photo Privacy</Label>
                    <p className="text-sm text-gray-500">Who can see your profile photo</p>
                  </div>
                  <Select 
                    value={preferences?.profile_photo_privacy || "everyone"} 
                    onValueChange={(value) => handlePreferenceChange("profile_photo_privacy", value)}
                  >
                    <SelectTrigger className="w-40">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="everyone">Everyone</SelectItem>
                      <SelectItem value="contacts">Contacts Only</SelectItem>
                      <SelectItem value="nobody">Nobody</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>
            )}

            {/* Add Friends Section */}
            {activeSection === "friends" && (
              <div className="space-y-6">
                {/* Send Friend Request */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <User className="h-5 w-5" />
                      Add Friends
                    </CardTitle>
                    <CardDescription>
                      Send friend requests using User ID
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <form onSubmit={handleSendFriendRequest} className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="friend_id">Friend's User ID</Label>
                        <Input
                          id="friend_id"
                          value={friendRequestForm.receiverId}
                          onChange={(e) => setFriendRequestForm(prev => ({ ...prev, receiverId: e.target.value }))}
                          placeholder="Enter your friend's User ID"
                          className="font-mono"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="friend_message">Message (Optional)</Label>
                        <Textarea
                          id="friend_message"
                          value={friendRequestForm.message}
                          onChange={(e) => setFriendRequestForm(prev => ({ ...prev, message: e.target.value }))}
                          placeholder="Hi! Let's be friends!"
                          rows={2}
                        />
                      </div>
                      <Button 
                        type="submit" 
                        disabled={sendFriendRequestMutation.isPending || !friendRequestForm.receiverId.trim()}
                        className="w-full"
                      >
                        {sendFriendRequestMutation.isPending ? "Sending..." : "Send Friend Request"}
                      </Button>
                    </form>
                  </CardContent>
                </Card>

                {/* Incoming Friend Requests */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <MessageSquare className="h-5 w-5" />
                      Friend Requests
                    </CardTitle>
                    <CardDescription>
                      Respond to incoming friend requests
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {friendRequestsLoading ? (
                      <div className="text-center py-8">
                        <div className="w-8 h-8 border-2 border-purple-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                        <p className="text-gray-500">Loading friend requests...</p>
                      </div>
                    ) : friendRequests && friendRequests.length > 0 ? (
                      <div className="space-y-3">
                        {friendRequests.map((request: any) => (
                          <div key={request.id} className="flex items-center justify-between p-4 border rounded-lg">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 bg-purple-600 rounded-full flex items-center justify-center">
                                <span className="text-white font-medium">
                                  {request.sender?.username?.charAt(0).toUpperCase()}
                                </span>
                              </div>
                              <div>
                                <p className="font-medium">{request.sender?.username}</p>
                                {request.message && (
                                  <p className="text-sm text-gray-600 dark:text-gray-400">{request.message}</p>
                                )}
                                <p className="text-xs text-gray-500">
                                  {new Date(request.created_at).toLocaleDateString()}
                                </p>
                              </div>
                            </div>
                            <div className="flex gap-2">
                              {processedRequests[request.id] ? (
                                <div className={`px-4 py-2 rounded-lg text-sm font-medium ${
                                  processedRequests[request.id] === 'accepted' 
                                    ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300' 
                                    : 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300'
                                }`}>
                                  {processedRequests[request.id] === 'accepted' ? 'Accepted' : 'Rejected'}
                                </div>
                              ) : (
                                <>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handleRespondToFriendRequest(request.id, false)}
                                    disabled={respondToFriendRequestMutation.isPending}
                                  >
                                    Reject
                                  </Button>
                                  <Button
                                    size="sm"
                                    onClick={() => handleRespondToFriendRequest(request.id, true)}
                                    disabled={respondToFriendRequestMutation.isPending}
                                  >
                                    Accept
                                  </Button>
                                </>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-8">
                        <MessageSquare className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                        <p className="text-gray-500">No friend requests</p>
                        <p className="text-sm text-gray-400">Friend requests will appear here</p>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Current Friends */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <User className="h-5 w-5" />
                      Your Friends
                    </CardTitle>
                    <CardDescription>
                      Friends you can chat with
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {friendsLoading ? (
                      <div className="text-center py-8">
                        <div className="w-8 h-8 border-2 border-purple-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                        <p className="text-gray-500">Loading friends...</p>
                      </div>
                    ) : friends && friends.length > 0 ? (
                      <div className="space-y-3">
                        {friends.map((friend) => (
                          <div key={friend.id} className="flex items-center justify-between p-3 border rounded-lg">
                            <div className="flex items-center gap-3">
                              <div className="relative">
                                <div className="w-10 h-10 bg-purple-600 rounded-full flex items-center justify-center">
                                  <span className="text-white font-medium">
                                    {friend.username.charAt(0).toUpperCase()}
                                  </span>
                                </div>
                                {friend.is_online && (
                                  <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-white"></div>
                                )}
                              </div>
                              <div>
                                <p className="font-medium">{friend.username}</p>
                                <p className="text-sm text-gray-500">
                                  {friend.is_online ? "Online" : "Offline"}
                                </p>
                              </div>
                            </div>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                // Navigate to chat with friend
                                onBack();
                                // This would trigger conversation selection
                              }}
                            >
                              Chat
                            </Button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-8">
                        <User className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                        <p className="text-gray-500">No friends yet</p>
                        <p className="text-sm text-gray-400">Add friends using their User ID</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            )}

            {/* Notifications Section */}
            {activeSection === "notifications" && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Bell className="h-5 w-5" />
                    Notifications
                  </CardTitle>
                  <CardDescription>
                    View and manage your notifications
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {notificationsLoading ? (
                    <div className="text-center py-8">
                      <div className="w-8 h-8 border-2 border-purple-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                      <p className="text-gray-500">Loading notifications...</p>
                    </div>
                  ) : notifications && notifications.length > 0 ? (
                    <div className="space-y-3">
                      {notifications.map((notification) => (
                        <div 
                          key={notification.id} 
                          className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                            notification.is_read 
                              ? "bg-gray-50 dark:bg-gray-800" 
                              : "bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800"
                          }`}
                          onClick={() => !notification.is_read && handleMarkNotificationAsRead(notification.id)}
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <div className="flex items-center gap-2">
                                <h4 className="font-medium">{notification.title}</h4>
                                {!notification.is_read && (
                                  <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
                                )}
                              </div>
                              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                                {notification.message}
                              </p>
                              <p className="text-xs text-gray-500 mt-2">
                                {new Date(notification.created_at).toLocaleString()}
                              </p>
                            </div>
                            {notification.type === 'friend_request' && (
                              <div className="ml-4">
                                <Badge variant="secondary">Friend Request</Badge>
                              </div>
                            )}
                            {notification.type === 'friend_accepted' && (
                              <div className="ml-4">
                                <Badge variant="default">Friend Accepted</Badge>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <Bell className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                      <p className="text-gray-500">No notifications</p>
                      <p className="text-sm text-gray-400">Notifications will appear here</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Blocked Users Section */}
            {activeSection === "blocked" && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <UserX className="h-5 w-5" />
                  Blocked Users
                </CardTitle>
                <CardDescription>
                  Manage users you have blocked from contacting you
                </CardDescription>
              </CardHeader>
              <CardContent>
                {blockedLoading ? (
                  <div className="text-center py-8">
                    <div className="w-8 h-8 border-2 border-purple-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                    <p className="text-gray-500">Loading blocked users...</p>
                  </div>
                ) : blockedUsers && blockedUsers.length > 0 ? (
                  <div className="space-y-3">
                    {blockedUsers.map((blockedUser) => (
                      <div key={blockedUser.id} className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-purple-600 rounded-full flex items-center justify-center">
                            <span className="text-white font-medium">
                              {blockedUser.username.charAt(0).toUpperCase()}
                            </span>
                          </div>
                          <div>
                            <p className="font-medium">{blockedUser.username}</p>
                            <p className="text-sm text-gray-500">
                              Blocked on {new Date(blockedUser.created_at || "").toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleUnblockUser(blockedUser.id)}
                          disabled={unblockUserMutation.isPending}
                        >
                          Unblock
                        </Button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <UserX className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-500">No blocked users</p>
                    <p className="text-sm text-gray-400">Users you block will appear here</p>
                  </div>
                )}
              </CardContent>
            </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}