import { Navigate, Outlet } from "react-router-dom";
import { getToken, getUser } from "../utils/auth";

// Blocks the page unless the user is logged in
export function RequireAuth() {
    return getToken() ? <Outlet /> : <Navigate to="/login" replace />;
}

// Blocks the page unless the user has one of the given roles
export function RequireRole({ roles }) {
    const user = getUser();

    if (!user || !roles.includes(user.role)) {
        return (
            <div className="alert alert-warning m-4">
                <h5 className="mb-1">Access denied</h5>
                You do not have permission to open this page.
            </div>
        );
    }

    return <Outlet />;
}
