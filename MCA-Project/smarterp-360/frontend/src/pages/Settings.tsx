import { useState } from 'react';
import { 
  UserIcon, 
  BuildingOfficeIcon, 
  CogIcon, 
  BellIcon,
  ShieldCheckIcon,
  PaintBrushIcon,
  GlobeAltIcon,
  ServerIcon
} from '@heroicons/react/24/outline';

// Settings Navigation
function SettingsNav({ active, setActive }: { active: string; setActive: (v: string) => void }) {
  const items = [
    { id: 'company', label: 'Company', icon: BuildingOfficeIcon },
    { id: 'users', label: 'Users & Roles', icon: UserIcon },
    { id: 'notifications', label: 'Notifications', icon: BellIcon },
    { id: 'security', label: 'Security', icon: ShieldCheckIcon },
    { id: 'appearance', label: 'Appearance', icon: PaintBrushIcon },
    { id: 'localization', label: 'Localization', icon: GlobeAltIcon },
    { id: 'integrations', label: 'Integrations', icon: CogIcon },
    { id: 'system', label: 'System', icon: ServerIcon },
  ];

  return (
    <nav className="space-y-1">
      {items.map((item) => (
        <button
          key={item.id}
          onClick={() => setActive(item.id)}
          className={`w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
            active === item.id
              ? 'bg-primary-50 text-primary-700'
              : 'text-gray-600 hover:bg-gray-50'
          }`}
        >
          <item.icon className="w-5 h-5" />
          {item.label}
        </button>
      ))}
    </nav>
  );
}

// Company Settings
function CompanySettings() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-gray-900">Company Information</h2>
        <p className="text-sm text-gray-500">Manage your organization details</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Company Name</label>
          <input type="text" className="input-field" defaultValue="SmartERP 360 Solutions Pvt Ltd" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Legal Name</label>
          <input type="text" className="input-field" defaultValue="SmartERP 360 Solutions Private Limited" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">GST Number</label>
          <input type="text" className="input-field" defaultValue="29ABCDE1234F1Z5" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">PAN Number</label>
          <input type="text" className="input-field" defaultValue="ABCDE1234F" />
        </div>
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
          <textarea className="input-field" rows={3} defaultValue="123 Tech Park, Whitefield, Bangalore - 560066, Karnataka, India" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
          <input type="text" className="input-field" defaultValue="+91 80 1234 5678" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
          <input type="email" className="input-field" defaultValue="info@smarterp360.com" />
        </div>
      </div>

      <div className="flex justify-end">
        <button className="btn-primary">Save Changes</button>
      </div>
    </div>
  );
}

// Users & Roles
function UsersSettings() {
  const users = [
    { id: 1, name: 'Admin User', email: 'admin@smarterp.com', role: 'Super Admin', status: 'Active' },
    { id: 2, name: 'Rajesh Kumar', email: 'rajesh@smarterp.com', role: 'Manager', status: 'Active' },
    { id: 3, name: 'Priya Sharma', email: 'priya@smarterp.com', role: 'Sales Rep', status: 'Active' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Users & Roles</h2>
          <p className="text-sm text-gray-500">Manage user access and permissions</p>
        </div>
        <button className="btn-primary">Add User</button>
      </div>

      <div className="overflow-hidden border border-gray-200 rounded-lg">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Email</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Role</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 bg-white">
            {users.map((user) => (
              <tr key={user.id}>
                <td className="px-4 py-3 font-medium">{user.name}</td>
                <td className="px-4 py-3 text-gray-500">{user.email}</td>
                <td className="px-4 py-3">
                  <span className="badge badge-primary">{user.role}</span>
                </td>
                <td className="px-4 py-3">
                  <span className="badge badge-success">{user.status}</span>
                </td>
                <td className="px-4 py-3">
                  <button className="text-primary-600 hover:text-primary-700 text-sm font-medium">Edit</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// Notification Settings
function NotificationSettings() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-gray-900">Notification Preferences</h2>
        <p className="text-sm text-gray-500">Configure how you receive notifications</p>
      </div>

      <div className="space-y-4">
        {[
          { title: 'Order Updates', description: 'Notifications about new orders and status changes' },
          { title: 'Inventory Alerts', description: 'Low stock and reorder point notifications' },
          { title: 'Payment Received', description: 'Alerts when payments are received' },
          { title: 'System Updates', description: 'Important system and maintenance notifications' },
          { title: 'AI Recommendations', description: 'Smart suggestions from AI assistant' },
        ].map((item) => (
          <div key={item.title} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
            <div>
              <h3 className="font-medium text-gray-900">{item.title}</h3>
              <p className="text-sm text-gray-500">{item.description}</p>
            </div>
            <div className="flex gap-4">
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" defaultChecked className="rounded text-primary-600" />
                Email
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" defaultChecked className="rounded text-primary-600" />
                Push
              </label>
            </div>
          </div>
        ))}
      </div>

      <div className="flex justify-end">
        <button className="btn-primary">Save Preferences</button>
      </div>
    </div>
  );
}

// Security Settings
function SecuritySettings() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-gray-900">Security Settings</h2>
        <p className="text-sm text-gray-500">Manage authentication and security options</p>
      </div>

      <div className="space-y-4">
        <div className="p-4 border border-gray-200 rounded-lg">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-medium text-gray-900">Two-Factor Authentication</h3>
              <p className="text-sm text-gray-500">Add an extra layer of security to your account</p>
            </div>
            <button className="btn-secondary">Enable 2FA</button>
          </div>
        </div>

        <div className="p-4 border border-gray-200 rounded-lg">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-medium text-gray-900">Session Timeout</h3>
              <p className="text-sm text-gray-500">Automatically log out after inactivity</p>
            </div>
            <select className="input-field w-auto">
              <option>15 minutes</option>
              <option>30 minutes</option>
              <option>1 hour</option>
              <option>4 hours</option>
            </select>
          </div>
        </div>

        <div className="p-4 border border-gray-200 rounded-lg">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-medium text-gray-900">Password Policy</h3>
              <p className="text-sm text-gray-500">Minimum password requirements</p>
            </div>
            <button className="text-primary-600 hover:text-primary-700 text-sm font-medium">Configure</button>
          </div>
        </div>
      </div>
    </div>
  );
}

// Default Settings Content
function DefaultSettings({ section }: { section: string }) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-gray-900 capitalize">{section} Settings</h2>
        <p className="text-sm text-gray-500">Configure {section} preferences</p>
      </div>
      <div className="p-8 border-2 border-dashed border-gray-200 rounded-lg text-center">
        <p className="text-gray-500">{section.charAt(0).toUpperCase() + section.slice(1)} settings will be configured here</p>
      </div>
    </div>
  );
}

export default function Settings() {
  const [activeSection, setActiveSection] = useState('company');

  const renderContent = () => {
    switch (activeSection) {
      case 'company':
        return <CompanySettings />;
      case 'users':
        return <UsersSettings />;
      case 'notifications':
        return <NotificationSettings />;
      case 'security':
        return <SecuritySettings />;
      default:
        return <DefaultSettings section={activeSection} />;
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-title">Settings</h1>
        <p className="page-subtitle">Manage your application preferences</p>
      </div>

      <div className="flex gap-8">
        <div className="w-64 shrink-0">
          <div className="card p-4">
            <SettingsNav active={activeSection} setActive={setActiveSection} />
          </div>
        </div>
        <div className="flex-1">
          <div className="card p-6">
            {renderContent()}
          </div>
        </div>
      </div>
    </div>
  );
}
