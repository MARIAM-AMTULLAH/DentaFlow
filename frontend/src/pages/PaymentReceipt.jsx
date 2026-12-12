import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../api/axios";
import { formatMoney } from "../utils/auth";

export default function PaymentReceipt() {
    const { id } = useParams();

    const [receipt, setReceipt] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        api.get(`/payments/${id}/receipt`)
            .then(res => setReceipt(res.data))
            .catch(err => setError(err.response?.data?.message || "Unable to load receipt."))
            .finally(() => setLoading(false));
    }, [id]);

    if (loading) {
        return <div className="container py-5 text-center">Preparing receipt...</div>;
    }

    if (!receipt) {
        return (
            <div className="container py-5">
                <div className="alert alert-danger">{error || "Receipt not found."}</div>
                <Link to="/payments" className="btn btn-secondary">Back to Payments</Link>
            </div>
        );
    }

    const reversed = receipt.PaymentStatus === "Reversed";
    const receiptNo = `RCT-${String(receipt.PaymentID).padStart(5, "0")}`;

    return (
        <div className="container-fluid py-3">
            <div className="d-flex justify-content-between align-items-center mb-4 no-print">
                <Link to={`/payments/view/${receipt.PaymentID}`} className="text-decoration-none">
                    <i className="bi bi-arrow-left me-2"></i>
                    Back to Payment
                </Link>

                <button className="btn btn-primary" onClick={() => window.print()}>
                    <i className="bi bi-printer me-2"></i>
                    Print / Save as PDF
                </button>
            </div>

            <div className="receipt-paper">
                {reversed && <div className="receipt-watermark">REVERSED</div>}

                <div className="text-center border-bottom pb-3 mb-4">
                    <h3 className="fw-bold mb-0">Smile With Dr. Asha</h3>
                    <p className="text-muted mb-0">Dental Clinic · Payment Receipt</p>
                </div>

                <div className="d-flex justify-content-between mb-4">
                    <div>
                        <small className="text-muted d-block">Receipt No.</small>
                        <strong>{receiptNo}</strong>
                    </div>
                    <div className="text-end">
                        <small className="text-muted d-block">Date</small>
                        <strong>{new Date(receipt.PaymentDate).toLocaleString()}</strong>
                    </div>
                </div>

                <div className="row g-3 mb-4">
                    <div className="col-6">
                        <small className="text-muted d-block">Patient</small>
                        <strong>{receipt.PatientName}</strong>
                    </div>
                    <div className="col-6">
                        <small className="text-muted d-block">Patient ID</small>
                        <strong>{receipt.PatientCode}</strong>
                    </div>
                    <div className="col-6">
                        <small className="text-muted d-block">Treatment</small>
                        <strong>
                            {receipt.TypeName}
                            {receipt.TreatmentDescription ? ` – ${receipt.TreatmentDescription}` : ""}
                        </strong>
                    </div>
                    <div className="col-6">
                        <small className="text-muted d-block">Payment Method</small>
                        <strong>{receipt.PaymentMethod}</strong>
                    </div>
                </div>

                <table className="table table-bordered mb-4">
                    <tbody>
                        <tr>
                            <td>Agreed Treatment Amount</td>
                            <td className="text-end">{formatMoney(receipt.AgreedAmount)}</td>
                        </tr>
                        <tr>
                            <td>Previous Balance</td>
                            <td className="text-end">{formatMoney(receipt.PreviousBalance)}</td>
                        </tr>
                        <tr className="table-success">
                            <td><strong>Amount Received</strong></td>
                            <td className="text-end"><strong>{formatMoney(receipt.Amount)}</strong></td>
                        </tr>
                        <tr>
                            <td>Remaining Balance</td>
                            <td className="text-end">{formatMoney(receipt.RemainingBalance)}</td>
                        </tr>
                    </tbody>
                </table>

                {reversed && (
                    <div className="alert alert-secondary">
                        <strong>This payment was reversed.</strong>{" "}
                        {receipt.ReversalReason && <>Reason: {receipt.ReversalReason}</>}
                    </div>
                )}

                <div className="d-flex justify-content-between mt-5 pt-3">
                    <div>
                        <small className="text-muted d-block">Received By</small>
                        <strong>{receipt.ReceivedBy || "-"}</strong>
                    </div>
                    <div className="text-end">
                        <div className="receipt-signature"></div>
                        <small className="text-muted">Authorized Signature</small>
                    </div>
                </div>

                <p className="text-center text-muted small mt-4 mb-0">
                    Thank you for choosing Smile With Dr. Asha Dental Clinic.
                </p>
            </div>
        </div>
    );
}
