import { fileKey, type FileLabels } from '../lib/files'
import { tr } from '../lib/i18n'

/** Lets a student give an attached file a readable name. Journey levels about the file use it. */
export default function FileLabelInput({
  file,
  labels,
  onChange,
}: {
  file: File
  labels: FileLabels
  onChange: (labels: FileLabels) => void
}) {
  const key = fileKey(file)
  return (
    <input
      aria-label={tr('Display name for {file}', { file: file.name })}
      placeholder={tr('Display name, used in level titles (optional)')}
      maxLength={80}
      value={labels[key] ?? ''}
      onChange={(e) => onChange({ ...labels, [key]: e.target.value })}
      className="form-control form-control-sm mt-1"
    />
  )
}
