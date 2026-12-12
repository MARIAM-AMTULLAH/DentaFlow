import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api from "../api/axios";
import { formatMoney, getUser } from "../utils/auth";

export default function ExpenseDetails() {
    const { id } = useParams();
    const navigate = useNavigate();
    const isAdmin = getUser()?.role === "Administrator";

    const [expense, setExpense] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        api.get(`/expenses/${id}`)
            .then(res => setExpense(res.data))
            .catch(err => setError(err.response?.data?.message || "Unable to load expense."))
            .finally(() => setLoading(false));
    }, [id]);

    const handleDelete = async () => {
        if (!window.confirm("Delete this expense permanently? This cannot be undone.")) return;

        try {
            await api.delete(`/expenses/${id}`);
            navigate("/expenses");
        } catch (err) {
            setError(err.response?.data?.message || "Unable to delete expense.");
        }
    };

    if (loading) {
        return <div className="container py-5 text-center">Loading expense...</div>;
    }

    if (!expense) {
        return (
            <div className="container py-5">
                <div className="alert alert-danger">{error || "Expense not found."}</div>
                <Link to="/expenses" className="btn btn-secondary">Back to Expenses</Link>
            </div>
        );
    }

    return (
        <div className="container-fluid py-3">
            <Link to="/expenses" className="text-decoration-none">
                <i className="bi bi-arrow-left me-2"></i>
                Back to Expenses
            </Link>

            <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 my-4">
                <div>
                    <h2 className="fw-bold mb-1">Expense Details</h2>
                    <p className="text-muted mb-0">
                        EXP-{String(expense.ExpenseID).padStart(5, "0")}
                    </p>
                </div>

                <div className="d-flex gap-2">
                    <Link to={`/expenses/edit/${expense.ExpenseID}`} className="btn btn-outline-primary">
                        <i className="bi bi-pencil me-2"></i>Edit
                    </Link>
                    {isAdmin && (
                        <button className="btn btn-outline-danger" onClick={handleDelete}>
                            <i className="bi bi-trash me-2"></i>Delete
                        </button>
                    )}
                </div>
            </div>

            {error && <div className="alert alert-danger">{error}</div>}

            <div className="card border-0 shadow-sm">
                <div className="card-body p-4">
                    <div className="row g-4">
                        <div className="col-md-6">
                            <small className="text-muted">Expense Title</small>
                            <h6>{expense.ExpenseTitle}</h6>
                        </div>
                        <div className="col-md-6">
                            <small className="text-muted">Category</small>
                            <h6>{expense.Category}</h6>
                        </div>
                        <div className="col-md-6">
                            <small className="text-muted">Amount</small>
                            <h4 className="text-danger fw-bold">{formatMoney(expense.Amount)}</h4>
                        </div>
                        <div className="col-md-6">
                            <small className="text-muted">Expense Date</small>
                            <h6>{new Date(expense.ExpenseDate).toLocaleDateString()}</h6>
                        </div>
                        <div className="col-md-6">
                            <small className="text-muted">Recorded By</small>
                            <h6>{expense.RecordedBy || "-"}</h6>
                        </div>
                        <div className="col-12">
                            <small className="text-muted">Description</small>
                            <h6>{expense.Description || "-"}</h6>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
