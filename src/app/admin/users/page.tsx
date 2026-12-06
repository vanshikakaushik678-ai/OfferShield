
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import {
  ShieldCheck,
  Users,
  UserCog,
  Search,
  ArrowLeft,
  Clock,
  CalendarDays,
  Mail,
  ShieldAlert,
} from "lucide-react";
import Link from "next/link";

export const instant = false;

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login");
  }

  const currentUser = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { role: true },
  });

  if (currentUser?.role !== "ADMIN") {
    redirect("/");
  }

  const params = await searchParams;
  const query = params.q?.trim() || "";

  const users = await prisma.user.findMany({
    where: query
      ? {
          OR: [
            { name: { contains: query } },
            { email: { contains: query } },
          ],
        }
      : undefined,
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      createdAt: true,
      lastLoginAt: true,
      accounts: {
        select: { provider: true },
      },
    },
  });

  const [totalUsers, adminCount] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { role: "ADMIN" } }),
  ]);

  const normalUsers = totalUsers - adminCount;

  return (
    <main className="admin-shell">
      <header className="admin-header">
        <Link href="/" className="admin-brand">
          <span className="admin-brand-icon">
            <ShieldCheck size={23} />
          </span>
          <span>
            <strong>OfferShield</strong>
            <small>ADMINISTRATION</small>
          </span>
        </Link>

        <Link href="/" className="admin-back">
          <ArrowLeft size={16} />
          Back to Dashboard
        </Link>
      </header>

      <div className="admin-content">
        <div className="admin-welcome">
          <div>
            <div className="admin-kicker">
              <ShieldCheck size={14} /> ADMIN CONTROL CENTER
            </div>
            <h1>User Management</h1>
            <p>
              Monitor registered accounts and manage your platform overview.
            </p>
          </div>
          <span className="admin-status">
            <span /> Administrator access
          </span>
        </div>

        <section className="admin-stats">
          <article className="admin-stat-card">
            <div className="admin-stat-icon purple">
              <Users size={21} />
            </div>
            <span>TOTAL USERS</span>
            <strong>{totalUsers}</strong>
            <small>Registered accounts</small>
          </article>

          <article className="admin-stat-card">
            <div className="admin-stat-icon cyan">
              <UserCog size={21} />
            </div>
            <span>ADMINISTRATORS</span>
            <strong>{adminCount}</strong>
            <small>Privileged accounts</small>
          </article>

          <article className="admin-stat-card">
            <div className="admin-stat-icon green">
              <ShieldCheck size={21} />
            </div>
            <span>STANDARD USERS</span>
            <strong>{normalUsers}</strong>
            <small>Regular accounts</small>
          </article>
        </section>

        <section className="admin-users-panel">
          <div className="admin-panel-heading">
            <div>
              <h2>Registered users</h2>
              <p>Account details and authentication information</p>
            </div>
            <span className="admin-total-badge">
              {users.length} RESULTS
            </span>
          </div>

          <form className="admin-search" action="/admin/users" method="GET">
            <Search size={18} />
            <input
              type="search"
              name="q"
              defaultValue={query}
              placeholder="Search by name or email..."
            />
            <button type="submit">Search</button>
          </form>

          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>USER</th>
                  <th>ROLE</th>
                  <th>PROVIDER</th>
                  <th>JOINED</th>
                  <th>LAST LOGIN</th>
                </tr>
              </thead>

              <tbody>
                {users.map((user) => (
                  <tr key={user.id}>
                    <td>
                      <div className="admin-user-cell">
                        <div className="admin-user-avatar">
                          {(user.name || user.email || "U")
                            .charAt(0)
                            .toUpperCase()}
                        </div>
                        <div>
                          <strong>{user.name || "Unnamed user"}</strong>
                          <span>
                            <Mail size={12} />
                            {user.email}
                          </span>
                        </div>
                      </div>
                    </td>

                    <td>
                      <span
                        className={`admin-role ${
                          user.role === "ADMIN" ? "admin-role-admin" : ""
                        }`}
                      >
                        {user.role === "ADMIN" ? (
                          <ShieldCheck size={13} />
                        ) : (
                          <Users size={13} />
                        )}
                        {user.role}
                      </span>
                    </td>

                    <td>
                      <span className="admin-provider">
                        {user.accounts.length
                          ? user.accounts.map((a) => a.provider).join(", ")
                          : "Email / Password"}
                      </span>
                    </td>

                    <td>
                      <span className="admin-date">
                        <CalendarDays size={13} />
                        {user.createdAt.toLocaleDateString("en-IN")}
                      </span>
                    </td>

                    <td>
                      <span className="admin-date">
                        <Clock size={13} />
                        {user.lastLoginAt
                          ? user.lastLoginAt.toLocaleDateString("en-IN")
                          : "Not available"}
                      </span>
                    </td>
                  </tr>
                ))}

                {users.length === 0 && (
                  <tr>
                    <td colSpan={5} className="admin-empty">
                      <ShieldAlert size={24} />
                      <strong>No users found</strong>
                      <span>Try another name or email address.</span>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="admin-panel-footer">
            <ShieldCheck size={15} />
            Passwords and password hashes are never exposed.
          </div>
        </section>

        <footer className="admin-footer">
          © 2026 OfferShield AI · Secure Administration
        </footer>
      </div>
    </main>
  );
}
