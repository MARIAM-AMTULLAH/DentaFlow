import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";

export default function Expenses() {
    const [expenses, setExpenses] = useState([]);
    const [error, setError] = useState("");

    useEffect(() => {
        api.get("/expenses")
            .then(res => setExpenses(res.data))
            .catch(err => setError(
                err.response?.data?.message || "Unable to load expenses."
            ));
    }, []);

    const total = expenses.reduce(
        (sum, item) => sum + Number(item.Amount || 0), 0
    );

    return (
        <div className="container-fluid p-4">
            <div className="d-flex justify-content-between align-items-center mb-4">
                <div>
                    <h2>Expense Management</h2>
                    <p className="text-muted">Track clinic operational expenses.</p>
                </div>
                <Link to="/expenses/add" className="btn btn-primary">
                    + Add Expense
                </Link>
            </div>

            {error && <div className="alert alert-danger">{error}</div>}

            <div className="card p-3 mb-4 shadow-sm">
                <div className="text-muted">Total Recorded Expenses</div>
                <h3>Rs. {total.toLocaleString("en-PK")}</h3>
            </div>

            <div className="card shadow-sm">
                <div className="table-responsive">
                    <table className="table table-hover mb-0">
                        <thead className="table-light">
                            <tr>
                                <th>Date</th>
                                <th>Expense</th>
                                <th>Category</th>
                                <th>Amount</th>
                                <th>Recorded By</th>
                                <th>Description</th>
                                <th>Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {expenses.map(item => (
                                <tr key={item.ExpenseID}>
                                    <td>{new Date(item.ExpenseDate).toLocaleDateString()}</td>
                                    <td>{item.ExpenseTitle}</td>
                                    <td>{item.Category}</td>
                                    <td>Rs. {Number(item.Amount).toLocaleString("en-PK")}</td>
                                    <td>{item.RecordedBy || "-"}</td>
                                    <td>{item.Description || "-"}</td>
                                    <td>
                                        <Link to={`/expenses/view/${item.ExpenseID}`}
                                            className="btn btn-sm btn-outline-primary me-2">View</Link>
                                        <Link to={`/expenses/edit/${item.ExpenseID}`}
                                            className="btn btn-sm btn-outline-secondary">Edit</Link>
                                    </td>
                                </tr>
                            ))}
                            {expenses.length === 0 && (
                                <tr>
                                    <td colSpan="7" className="text-center p-4 text-muted">
                                        No expenses recorded yet.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}