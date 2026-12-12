import { Link } from "react-router-dom";

function NotFound() {
    return (
        <div className="text-center mt-5">
            <h2>404 - Page Not Found</h2>
            <Link to="/" className="btn btn-primary">
                Back to Dashboard
            </Link>
        </div>
    );
}

export default NotFound;