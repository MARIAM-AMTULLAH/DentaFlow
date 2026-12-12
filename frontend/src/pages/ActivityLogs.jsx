import { useEffect, useState } from "react";
import api from "../api/axios";

export default function ActivityLogs() {
    const [logs, setLogs] = useState([]);
    const [search, setSearch] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(true);

    const loadLogs = async (term = search) => {
        setLoading(true);
        try {
            const res = await api.get("/logs", { params: { search: term } });
            setLogs(res.data);
            setError("");
        } catch (err) {
            setError(err.response?.data?.message || "Unable to load activity logs.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadLogs("");
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const handleSearch = (e) => {
        e.preventDefault();
        loadLogs(search);
    };

    return (
        <div className="container-fluid p-4">
            <div className="mb-4">
                <h2>Activity Logs</h2>
                <p className="text-muted mb-0">
                    Audit trail of important system activities. Logs are read-only.
                </p>
            </div>

            {error && <div className="alert alert-danger">{error}</div>}

            <form className="card p-3 mb-4 shadow-sm" onSubmit={handleSearch}>
                <div className="row g-2">
                    <div className="col-md-9">
                        <input className="form-control" placeholder="Search by user, action or details..."
                            value={search} onChange={(e) => setSearch(e.target.value)} />
                    </div>
                    <div className="col-md-3">
                        <button className="btn btn-primary w-100" type="submit">Search</button>
                    </div>
                </div>
            </form>

            <div className="card shadow-sm">
                <div className="table-responsive">
                    <table className="table table-hover align-middle mb-0">
                        <thead className="table-light">
                            <tr>
                                <th>Time</th>
                                <th>User</th>
                                <th>Action</th>
                                <th>Record</th>
                                <th>Details</th>
                            </tr>
                        </thead>
                        <tbody>
                            {logs.map(l => (
                                <tr key={l.LogID}>
                                    <td>{l.CreatedAt ? new Date(l.CreatedAt).toLocaleString() : "-"}</td>
                                    <td>{l.UserName || "System"}</td>
                                    <td><span className="badge bg-light text-dark border">{l.Action}</span></td>
                                    <td>{l.EntityName ? `${l.EntityName}${l.EntityID ? " #" + l.EntityID : ""}` : "-"}</td>
                                    <td>{l.Details || "-"}</td>
                                </tr>
                            ))}
                            {!loading && logs.length === 0 && (
                                <tr><td colSpan="5" className="text-center text-muted p-4">
                                    No activity recorded yet.
                                </td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
