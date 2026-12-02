export default function ShopLoading() {
  return (
    <div className="container" style={{ padding: '3rem 1.5rem' }}>
      <div className="skeleton" style={{ height: '42px', width: '280px', marginBottom: '1rem' }} />
      <div className="skeleton" style={{ height: '120px', marginBottom: '2rem' }} />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: '1.35rem' }}>
        {[1, 2, 3, 4, 5, 6, 7, 8].map(i => (
          <div key={i} className="skeleton" style={{ height: '360px' }} />
        ))}
      </div>
    </div>
  );
}
