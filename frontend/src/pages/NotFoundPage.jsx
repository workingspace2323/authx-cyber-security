import '../styles/Pages.css'

function NotFoundPage() {
  return (
    <div className="page-container">
      <div className="card not-found-card">
        <h1>404 - Page Not Found</h1>
        <p>The page you're looking for doesn't exist.</p>
        <a href="/dashboard" className="btn btn-primary">Go to Dashboard</a>
      </div>
    </div>
  )
}

export default NotFoundPage
