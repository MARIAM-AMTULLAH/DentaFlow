
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";

function Payments() {
    const [payments, setPayments] = useState([]);
    const [search, setSearch] = useState("");
    const [status, setStatus] = useState("All");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const fetchPayments = async () => {
        try {
            setLoading(true);
            const response = await api.get("/payments");
            setPayments(response.data);
            setError("");
        } catch (err) {
            setError(err.response?.data?.message || "Unable to load payments.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchPayments();
    }, []);

    const filteredPayments = useMemo(() => {
        return payments.filter((payment) => {
            const term = search.toLowerCase();

            const matchesSearch =
                String(payment.PaymentID).includes(term) ||
                (payment.PatientName || "").toLowerCase().includes(term) ||
                (payment.PatientCode || "").toLowerCase().includes(term) ||
                (payment.TreatmentDescription || "").toLowerCase().includes(term);

            const matchesStatus =
                status === "All" || payment.PaymentStatus === status;

            return matchesSearch && matchesStatus;
        });
    }, [payments, search, status]);

    const totalCollected = payments
        .filter(p => p.PaymentStatus === "Active")
        .reduce((sum, p) => sum + Number(p.Amount), 0);

    const formatDate = (date) => {
        if (!date) return "-";
        return new Date(date).toLocaleDateString();
    };

    return (
        <div className="container-fluid py-3">
            <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 mb-4">
                <div>
                    <h2 className="fw-bold mb-1">Payment Management</h2>
                    <p className="text-muted mb-0">
                        Manage patient payments and transaction history.
                    </p>
                </div>

                <Link to="/payments/add" className="btn btn-primary">
                    <i className="bi bi-plus-circle me-2"></i>
                    Record Payment
                </Link>
            </div>

            {error && <div className="alert alert-danger">{error}</div>}

            <div className="row g-3 mb-4">
                <div className="col-md-6 col-xl-4">
                    <div className="card shadow-sm border-0 h-100">
                        <div className="card-body">
                            <p className="text-muted mb-1">Total Transactions</p>
                            <h3 className="fw-bold mb-0">{payments.length}</h3>
                        </div>
                    </div>
                </div>

                <div className="col-md-6 col-xl-4">
                    <div className="card shadow-sm border-0 h-100">
                        <div className="card-body">
                            <p className="text-muted mb-1">Total Collected</p>
                            <h3 className="fw-bold text-success mb-0">
                                Rs. {totalCollected.toLocaleString("en-PK")}
                            </h3>
                            <small className="text-muted">
                                Excludes reversed payments
                            </small>
                        </div>
                    </div>
                </div>
            </div>

            <div className="card shadow-sm border-0">
                <div className="card-body">
                    <div className="row g-3 mb-3">
                        <div className="col-md-8">
                            <input
                                type="text"
                                className="form-control"
                                placeholder="Search payment ID, patient name or code..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                            />
                        </div>

                        <div className="col-md-4">
                            <select
                                className="form-select"
                                value={status}
                                onChange={(e) => setStatus(e.target.value)}
                            >
                                <option value="All">All Payments</option>
                                <option value="Active">Active</option>
                                <option value="Reversed">Reversed</option>
                            </select>
                        </div>
                    </div>

                    {loading ? (
                        <p className="text-center py-4">Loading payments...</p>
                    ) : filteredPayments.length === 0 ? (
                        <div className="text-center py-5">
                            <i className="bi bi-wallet2 fs-1 text-muted"></i>
                            <h5 className="mt-3">No payments found</h5>
                            <p className="text-muted">
                                Record a payment or change your search.
                            </p>
                        </div>
                    ) : (
                        <div className="table-responsive">
                            <table className="table table-hover align-middle">
                                <thead className="table-light">
                                    <tr>
                                        <th>Payment ID</th>
                                        <th>Patient</th>
                                        <th>Treatment</th>
                                        <th>Amount</th>
                                        <th>Date</th>
                                        <th>Method</th>
                                        <th>Status</th>
                                        <th>Action</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {filteredPayments.map((payment) => (
                                        <tr key={payment.PaymentID}>
                                            <td>PAY-{String(payment.PaymentID).padStart(5, "0")}</td>
                                            <td>
                                                <strong>{payment.PatientName}</strong>
                                                <div className="small text-muted">
                                                    {payment.PatientCode}
                                                </div>
                                            </td>
                                            <td>{payment.TreatmentDescription || "-"}</td>
                                            <td className="fw-semibold">
                                                Rs. {Number(payment.Amount).toLocaleString("en-PK")}
                                            </td>
                                            <td>{formatDate(payment.PaymentDate)}</td>
                                            <td>{payment.PaymentMethod}</td>
                                            <td>
                                                <span className={`badge ${
                                                    payment.PaymentStatus === "Active"
                                                        ? "bg-success"
                                                        : "bg-secondary"
                                                }`}>
                                                    {payment.PaymentStatus}
                                                </span>
                                            </td>
                                            <td>
                                                <Link
                                                    to={`/payments/view/${payment.PaymentID}`}
                                                    className="btn btn-sm btn-outline-primary"
                                                >
                                                    View
                                                </Link>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

export default Payments;
