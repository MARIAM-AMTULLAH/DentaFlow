
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";

function Users() {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [search, setSearch] = useState("");

    const fetchUsers = async () => {
        try {
            const response = await api.get("/users");
            setUsers(response.data);
        } catch (err) {
            setError(err.response?.data?.message || "Failed to load users.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchUsers();
    }, []);

    const changeStatus = async (user) => {
        const action = user.IsActive ? "deactivate" : "activate";

        if (!window.confirm(`Are you sure you want to ${action} this user?`)) {
            return;
        }

        try {
            await api.patch(`/users/${user.UserID}/status`, {
                isActive: !user.IsActive
            });

            fetchUsers();
        } catch (err) {
            alert(err.response?.data?.message || "Unable to update user status.");
        }
    };

    const filteredUsers = users.filter(user =>
        `${user.FullName} ${user.Email} ${user.RoleName}`
            .toLowerCase()
            .includes(search.toLowerCase())
    );

    return (
        <div className="container-fluid">
            <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-3">
                <div>
                    <h2 className="fw-bold">User Management</h2>
                    <p className="text-muted mb-0">
                        Manage system accounts and permissions.
                    </p>
                </div>

                <Link to="/users/add" className="btn btn-primary">
                    <i className="bi bi-person-plus me-2"></i>
                    Add New User
                </Link>
            </div>

            <div className="card border-0 shadow-sm">
                <div className="card-body">
                    <div className="row mb-3">
                        <div className="col-md-5">
                            <input
                                type="text"
                                className="form-control"
                                placeholder="Search name, email or role..."
                                value={search}
                                onChange={e => setSearch(e.target.value)}
                            />
                        </div>
                    </div>

                    {loading ? (
                        <p>Loading users...</p>
                    ) : error ? (
                        <div className="alert alert-danger">{error}</div>
                    ) : (
                        <div className="table-responsive">
                            <table className="table table-hover align-middle">
                                <thead className="table-light">
                                    <tr>
                                        <th>ID</th>
                                        <th>Full Name</th>
                                        <th>Email</th>
                                        <th>Role</th>
                                        <th>Status</th>
                                        <th>Created</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {filteredUsers.map(user => (
                                        <tr key={user.UserID}>
                                            <td>{user.UserID}</td>
                                            <td className="fw-semibold">{user.FullName}</td>
                                            <td>{user.Email}</td>
                                            <td>{user.RoleName}</td>
                                            <td>
                                                <span className={`badge ${user.IsActive ? "bg-success" : "bg-secondary"}`}>
                                                    {user.IsActive ? "Active" : "Inactive"}
                                                </span>
                                            </td>
                                            <td>
                                                {user.CreatedAt
                                                    ? new Date(user.CreatedAt).toLocaleDateString()
                                                    : "-"}
                                            </td>
                                            <td>
                                                <div className="d-flex gap-2">
                                                    <Link
                                                        to={`/users/edit/${user.UserID}`}
                                                        className="btn btn-sm btn-outline-primary"
                                                        title="Edit"
                                                    >
                                                        <i className="bi bi-pencil"></i>
                                                    </Link>

                                                    <button
                                                        className={`btn btn-sm ${user.IsActive ? "btn-outline-danger" : "btn-outline-success"}`}
                                                        onClick={() => changeStatus(user)}
                                                        title={user.IsActive ? "Deactivate" : "Activate"}
                                                    >
                                                        <i className={`bi ${user.IsActive ? "bi-person-x" : "bi-person-check"}`}></i>
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}

                                    {filteredUsers.length === 0 && (
                                        <tr>
                                            <td colSpan="7" className="text-center text-muted py-4">
                                                No users found.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

export default Users;
