
import { useEffect, useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import api from "../api/axios";

function PaymentDetails() {
    const { id } = useParams();
    const navigate = useNavigate();

    const [payment, setPayment] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [reason, setReason] = useState("");
    const [reversing, setReversing] = useState(false);

    const fetchPayment = async () => {
        try {
            const response = await api.get(`/payments/${id}`);
            setPayment(response.data);
        } catch (err) {
            setError(err.response?.data?.message || "Unable to load payment.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchPayment();
    }, [id]);

    const handleReverse = async (e) => {
        e.preventDefault();
        setError("");

        if (!reason.trim()) {
            setError("Please provide a reversal reason.");
            return;
        }

        const confirmed = window.confirm(
            "Are you sure you want to reverse this payment? This action will preserve the original transaction."
        );

        if (!confirmed) return;

        try {
            setReversing(true);

            await api.patch(`/payments/${id}/reverse`, {
                ReversalReason: reason
            });

            await fetchPayment();
            setReason("");
        } catch (err) {
            setError(err.response?.data?.message || "Unable to reverse payment.");
        } finally {
            setReversing(false);
        }
    };

    if (loading) {
        return <div className="container py-5 text-center">Loading payment details...</div>;
    }

    if (!payment) {
        return (
            <div className="container py-5">
                <div className="alert alert-danger">{error || "Payment not found."}</div>
                <Link to="/payments" className="btn btn-secondary">Back to Payments</Link>
            </div>
        );
    }

    return (
        <div className="container-fluid py-3">
            <Link to="/payments" className="text-decoration-none">
                <i className="bi bi-arrow-left me-2"></i>
                Back to Payments
            </Link>

            <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 my-4">
                <div>
                    <h2 className="fw-bold mb-1">Payment Details</h2>
                    <p className="text-muted mb-0">
                        PAY-{String(payment.PaymentID).padStart(5, "0")}
                    </p>
                </div>

                <div className="d-flex align-items-center gap-2">
                <Link to={`/payments/receipt/${payment.PaymentID}`} className="btn btn-outline-primary">
                    <i className="bi bi-receipt me-2"></i>
                    View Receipt
                </Link>
                <span className={`badge fs-6 ${
                    payment.PaymentStatus === "Active"
                        ? "bg-success"
                        : "bg-secondary"
                }`}>
                    {payment.PaymentStatus}
                </span>
                </div>
            </div>

            {error && <div className="alert alert-danger">{error}</div>}

            <div className="card border-0 shadow-sm">
                <div className="card-body p-4">
                    <h5 className="fw-bold mb-3">Transaction Information</h5>

                    <div className="row g-4">
                        <div className="col-md-6">
                            <small className="text-muted">Patient Name</small>
                            <h6>{payment.PatientName}</h6>
                        </div>

                        <div className="col-md-6">
                            <small className="text-muted">Patient Code</small>
                            <h6>{payment.PatientCode}</h6>
                        </div>

                        <div className="col-md-6">
                            <small className="text-muted">Treatment</small>
                            <h6>{payment.TreatmentDescription || "-"}</h6>
                        </div>

                        <div className="col-md-6">
                            <small className="text-muted">Treatment ID</small>
                            <h6>{payment.TreatmentID}</h6>
                        </div>

                        <div className="col-md-6">
                            <small className="text-muted">Installment ID</small>
                            <h6>{payment.ScheduleID ?? "Not linked"}</h6>
                        </div>

                        <div className="col-md-6">
                            <small className="text-muted">Recorded By User ID</small>
                            <h6>{payment.RecordedByUserID}</h6>
                        </div>

                        <div className="col-md-6">
                            <small className="text-muted">Amount</small>
                            <h4 className="text-success fw-bold">
                                Rs. {Number(payment.Amount).toLocaleString("en-PK")}
                            </h4>
                        </div>

                        <div className="col-md-6">
                            <small className="text-muted">Payment Date</small>
                            <h6>{new Date(payment.PaymentDate).toLocaleString()}</h6>
                        </div>

                        <div className="col-md-6">
                            <small className="text-muted">Payment Method</small>
                            <h6>{payment.PaymentMethod}</h6>
                        </div>
                    </div>

                    {payment.PaymentStatus === "Reversed" && (
                        <div className="alert alert-secondary mt-4 mb-0">
                            <h6 className="fw-bold">Reversal Information</h6>
                            <p className="mb-1">
                                <strong>Reason:</strong> {payment.ReversalReason}
                            </p>
                            <p className="mb-0">
                                <strong>Reversed At:</strong>{" "}
                                {payment.ReversedAt
                                    ? new Date(payment.ReversedAt).toLocaleString()
                                    : "-"}
                            </p>
                        </div>
                    )}
                </div>
            </div>

            {payment.PaymentStatus === "Active" && (
                <div className="card border-0 shadow-sm mt-4">
                    <div className="card-body p-4">
                        <h5 className="fw-bold text-danger">Reverse Payment</h5>
                        <p className="text-muted">
                            Reversal preserves the original payment record and
                            excludes it from active collection totals.
                        </p>

                        <form onSubmit={handleReverse}>
                            <label className="form-label">Reason for Reversal *</label>
                            <textarea
                                className="form-control mb-3"
                                rows="3"
                                maxLength="300"
                                value={reason}
                                onChange={(e) => setReason(e.target.value)}
                                placeholder="Enter the reason for reversing this payment..."
                                required
                            />

                            <button
                                type="submit"
                                className="btn btn-danger"
                                disabled={reversing}
                            >
                                {reversing ? "Reversing..." : "Reverse Payment"}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            <button
                className="btn btn-outline-secondary mt-4"
                onClick={() => navigate("/payments")}
            >
                Back to Payment List
            </button>
        </div>
    );
}

export default PaymentDetails;
