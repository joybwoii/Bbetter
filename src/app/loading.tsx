export default function HomeLoading() {
  return (
    <div className="container" style={{ padding: '3rem 1.5rem' }}>
      <div className="skeleton" style={{ height: '380px', marginBottom: '3rem' }} />
      <div className="skeleton" style={{ height: '32px', width: '240px', marginBottom: '1.5rem' }} />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: '1.35rem' }}>
        {[1, 2, 3, 4, 5, 6, 7, 8].map(i => (
          <div key={i} className="skeleton" style={{ height: '360px' }} />
        ))}
      </div>
    </div>
  );
}
