import { getUsers } from '@/lib/actions/admin';
import styles from '../admin.module.css';

export const dynamic = 'force-dynamic';

export default async function AdminUsersPage() {
  const users = await getUsers();

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <h1 className={styles.pageTitle} style={{ marginBottom: 0 }}>Users Management</h1>
        <span style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>{users.length} total users</span>
      </div>

      <div className={styles.panelCard}>
        <table className={styles.table}>
          <thead>
            {/* Fixed: added missing <tr> wrapper that was previously absent */}
            <tr>
              <th>User</th>
              <th>Email</th>
              <th>Role</th>
              <th>Joined Date</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {users.length > 0 ? users.map((user: any) => (
              <tr key={user.id}>
                <td style={{ fontWeight: 500 }}>
                   <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <div className={styles.avatar} style={{ width: '32px', height: '32px', fontSize: '0.75rem' }}>
                        {user.displayName?.[0] || user.email?.[0]?.toUpperCase() || 'U'}
                      </div>
                      <span>{user.displayName || 'Unnamed User'}</span>
                   </div>
                </td>
                <td>{user.email}</td>
                <td>
                  <span className={styles.badge} style={{
                    background: user.role === 'ADMIN' ? 'rgba(139,92,246,0.2)' : 'rgba(107,114,128,0.15)',
                    color: user.role === 'ADMIN' ? '#7c3aed' : 'var(--text-muted)'
                  }}>
                    {user.role || 'USER'}
                  </span>
                </td>
                <td>{user.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'N/A'}</td>
                <td>
                  <span className={styles.badge} style={{ background: 'rgba(34,197,94,0.2)', color: 'var(--success)' }}>
                    Active
                  </span>
                </td>
              </tr>
            )) : (
              <tr>
                <td colSpan={5}>
                   <div className={styles.emptyState}>
                    <div className={styles.emptyIcon}>👥</div>
                    <h3>No users found</h3>
                    <p>When customers register, they will appear here.</p>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
