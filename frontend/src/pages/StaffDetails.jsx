import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../api/axios";
import { formatMoney } from "../utils/auth";

export default function StaffDetails() {
    const { id } = useParams();

    const [staff, setStaff] = useState(null);
    const [account, setAccount] = useState(null);
    const [treatments, setTreatments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const load = async () => {
        try {
            const res = await api.get(`/staff/${id}`);
            setStaff(res.data);

            // Linked login account (if any)
            if (res.data.UserID) {
                api.get(`/users/${res.data.UserID}`)
                    .then(r => setAccount(r.data))
                    .catch(() => setAccount(null));
            }

            // Treatments handled by this staff member (as dentist)
            api.get("/treatments")
                .then(r => setTreatments(
                    r.data.filter(t => String(t.DentistID) === String(id))
                ))
                .catch(() => setTreatments([]));
        } catch (err) {
            setError(err.response?.data?.message || "Unable to load staff member.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        load();
    }, [id]);

    const toggleStatus = async () => {
        try {
            await api.patch(`/staff/${id}/status`, { IsActive: !staff.IsActive });
            load();
        } catch (err) {
            setError(err.response?.data?.message || "Could not update status.");
        }
    };

    if (loading) {
        return <div className="container py-5 text-center">Loading staff details...</div>;
    }

    if (!staff) {
        return (
            <div className="container py-5">
                <div className="alert alert-danger">{error || "Staff member not found."}</div>
                <Link to="/staff" className="btn btn-secondary">Back to Staff</Link>
            </div>
        );
    }

    return (
        <div className="container-fluid py-3">
            <Link to="/staff" className="text-decoration-none">
                <i className="bi bi-arrow-left me-2"></i>
                Back to Staff
            </Link>

            <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 my-4">
                <div>
                    <h2 className="fw-bold mb-1">{staff.FullName}</h2>
                    <p className="text-muted mb-0">
                        STF-{String(staff.StaffID).padStart(4, "0")} · {staff.JobTitle}
                    </p>
                </div>

                <div className="d-flex align-items-center gap-2">
                    <span className={`badge fs-6 ${staff.IsActive ? "bg-success" : "bg-secondary"}`}>
                        {staff.IsActive ? "Active" : "Inactive"}
                    </span>
                    <Link to={`/staff/edit/${staff.StaffID}`} className="btn btn-outline-primary">
                        Edit
                    </Link>
                    <button
                        className={`btn ${staff.IsActive ? "btn-outline-danger" : "btn-outline-success"}`}
                        onClick={toggleStatus}
                    >
                        {staff.IsActive ? "Deactivate" : "Activate"}
                    </button>
                </div>
            </div>

            {error && <div className="alert alert-danger">{error}</div>}

            <div className="card border-0 shadow-sm mb-4">
                <div className="card-body p-4">
                    <h5 className="fw-bold mb-3">Staff Information</h5>
                    <div className="row g-4">
                        <div className="col-md-6">
                            <small className="text-muted">Full Name</small>
                            <h6>{staff.FullName}</h6>
                        </div>
                        <div className="col-md-6">
                            <small className="text-muted">Job Title</small>
                            <h6>{staff.JobTitle}</h6>
                        </div>
                        <div className="col-md-6">
                            <small className="text-muted">Phone</small>
                            <h6>{staff.Phone || "-"}</h6>
                        </div>
                        <div className="col-md-6">
                            <small className="text-muted">Joining Date</small>
                            <h6>
                                {staff.JoiningDate
                                    ? new Date(staff.JoiningDate).toLocaleDateString()
                                    : "-"}
                            </h6>
                        </div>
                    </div>
                </div>
            </div>

            <div className="card border-0 shadow-sm mb-4">
                <div className="card-body p-4">
                    <h5 className="fw-bold mb-3">Linked User Account</h5>
                    {account ? (
                        <div className="row g-4">
                            <div className="col-md-4">
                                <small className="text-muted">Name</small>
                                <h6>{account.FullName}</h6>
                            </div>
                            <div className="col-md-4">
                                <small className="text-muted">Email</small>
                                <h6>{account.Email}</h6>
                            </div>
                            <div className="col-md-4">
                                <small className="text-muted">Role</small>
                                <h6>{account.RoleName}</h6>
                            </div>
                        </div>
                    ) : (
                        <p className="text-muted mb-0">No login account is linked to this staff member.</p>
                    )}
                </div>
            </div>

            <div className="card border-0 shadow-sm">
                <div className="card-body p-4">
                    <h5 className="fw-bold mb-3">Assigned Treatments</h5>
                    <div className="table-responsive">
                        <table className="table table-hover align-middle mb-0">
                            <thead className="table-light">
                                <tr>
                                    <th>ID</th>
                                    <th>Patient</th>
                                    <th>Type</th>
                                    <th>Amount</th>
                                    <th>Status</th>
                                    <th></th>
                                </tr>
                            </thead>
                            <tbody>
                                {treatments.map(t => (
                                    <tr key={t.TreatmentID}>
                                        <td>{t.TreatmentID}</td>
                                        <td>{t.PatientName}</td>
                                        <td>{t.TypeName}</td>
                                        <td>{formatMoney(t.AgreedAmount)}</td>
                                        <td>{t.TreatmentStatus}</td>
                                        <td>
                                            <Link to={`/treatments/view/${t.TreatmentID}`}
                                                className="btn btn-sm btn-outline-primary">View</Link>
                                        </td>
                                    </tr>
                                ))}
                                {treatments.length === 0 && (
                                    <tr>
                                        <td colSpan="6" className="text-center text-muted p-4">
                                            No treatments assigned to this staff member.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );
}
