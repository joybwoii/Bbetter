export default function ProductLoading() {
  return (
    <div className="container" style={{ padding: '3rem 1.5rem' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '3rem' }}>
        <div className="skeleton" style={{ height: '460px' }} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div className="skeleton" style={{ height: '36px', width: '80%' }} />
          <div className="skeleton" style={{ height: '24px', width: '40%' }} />
          <div className="skeleton" style={{ height: '44px', width: '50%' }} />
          <div className="skeleton" style={{ height: '120px' }} />
          <div className="skeleton" style={{ height: '52px' }} />
        </div>
      </div>
    </div>
  );
}
