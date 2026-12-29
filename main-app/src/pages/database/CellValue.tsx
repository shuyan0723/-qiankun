import { databaseUi } from './styles';

export function cellText(value: unknown) {
  if (value === null || value === undefined) {
    return 'NULL';
  }
  if (typeof value === 'object') {
    return JSON.stringify(value);
  }
  return String(value);
}

function CellValue({ value }: { value: unknown }) {
  if (value === null || value === undefined) {
    return <span className={databaseUi.nullValue}>NULL</span>;
  }
  return <>{cellText(value)}</>;
}

export default CellValue;
