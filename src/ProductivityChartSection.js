import React from 'react';
import ProductivityChart from './ProductivityChart';

export default function ProductivityChartSection({ tasks }) {
  return (
    <div style={{ padding: 24 }}>
      <ProductivityChart tasks={tasks} />
    </div>
  );
}
