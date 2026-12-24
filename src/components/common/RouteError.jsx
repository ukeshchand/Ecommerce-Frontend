import { Link, isRouteErrorResponse, useRouteError } from 'react-router-dom';

/** Router error boundary: failed lazy chunk (e.g. after a deploy) or a render crash. */
export default function RouteError() {
  const error = useRouteError();
  const chunkFailed = error instanceof TypeError && /dynamically imported module|Importing a module script failed/i.test(error.message);
  const notFound = isRouteErrorResponse(error) && error.status === 404;

  return (
    <div className="auth-page">
      <div className="container">
        <div className="empty-state" role="alert">
          <h1 style={{ fontSize: '1.6rem', marginBottom: 10 }}>{notFound ? 'Page not found' : 'Something went wrong'}</h1>
          <p>
            {chunkFailed
              ? 'A new version of the site is available. Please reload the page.'
              : notFound ? 'The page you are looking for does not exist.' : 'An unexpected error occurred. Please try again.'}
          </p>
          <div className="form-actions" style={{ justifyContent: 'center' }}>
            <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>Reload</button>
            <Link to="/" className="btn btn-ghost">Go home</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
