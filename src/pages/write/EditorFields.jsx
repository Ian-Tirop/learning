// Form fields shared by the admin editor (PostEditor) and the reader-facing
// Submit page, so the two can't drift apart.
import { useState } from 'react'
import { uploadPostImage } from '../../data/accountStore'
import { coverPresets } from '../../data/coverPresets'
import { PostCover } from '../../components/PostCover'

const IMAGE_ACCEPT = 'image/png,image/jpeg,image/webp,image/gif'

export const BODY_PLACEHOLDER =
  'Write in plain paragraphs, separated by a blank line.\n\n' +
  '### Use this for a subheading\n\n' +
  '> Use this for a pulled quote\n\n' +
  '```\nUse triple backtick fences for code\n```'

// Runs `upload(file)` for a file input's change event with an
// uploading flag, reporting failures through `onError` and clearing the
// input afterwards so picking the same file again still fires a change.
function useImageUpload(onError) {
  const [uploading, setUploading] = useState(false)

  const handleChange = (upload) => async (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    setUploading(true)
    onError('')
    try {
      await upload(await uploadPostImage(file))
    } catch (err) {
      onError(err.message || 'Could not upload that image.')
    } finally {
      setUploading(false)
      event.target.value = ''
    }
  }

  return [uploading, handleChange]
}

export function CoverPicker({ cover, onChange, onError }) {
  const [uploading, handleUpload] = useImageUpload(onError)

  return (
    <div className="field">
      <span>Cover</span>
      <div className="cover-picker">
        {cover.type === 'image' && (
          <button type="button" className="cover-pick selected" aria-pressed="true" aria-label="Uploaded cover image">
            <PostCover cover={cover} size="thumb" />
          </button>
        )}
        {coverPresets.map((preset, index) => {
          const isSelected =
            cover.type !== 'image' &&
            preset.icon === cover.icon &&
            preset.from === cover.from &&
            preset.to === cover.to &&
            preset.angle === cover.angle
          return (
            <button
              key={index}
              type="button"
              className={`cover-pick${isSelected ? ' selected' : ''}`}
              onClick={() => onChange(preset)}
              aria-pressed={isSelected}
              aria-label={`Use ${preset.icon.replace('-icon', '')} cover`}
            >
              <PostCover cover={preset} size="thumb" />
            </button>
          )
        })}
        <label className="cover-pick cover-upload-pick">
          {uploading ? <span className="loading-note">Uploading…</span> : <span>Upload your own</span>}
          <input
            type="file"
            accept={IMAGE_ACCEPT}
            onChange={handleUpload((url) => onChange({ type: 'image', url }))}
            disabled={uploading}
            hidden
          />
        </label>
      </div>
      <p className="body-hint">
        On the live site, posts show an illustration matched to their topic, so the colour you
        pick here only appears in editor previews. Upload your own image to use that instead.
      </p>
    </div>
  )
}

// Uploads an image and splices `![](url)` into the body at the textarea's
// cursor, padded with blank lines so it lands as its own block.
export function InsertImageButton({ bodyText, textareaRef, onChange, onError }) {
  const [uploading, handleUpload] = useImageUpload(onError)

  const insertImage = (url) => {
    const textarea = textareaRef.current
    const insertion = `![](${url})`
    if (!textarea) {
      onChange((current) => `${current}${current ? '\n\n' : ''}${insertion}`)
      return
    }
    const start = textarea.selectionStart ?? bodyText.length
    const end = textarea.selectionEnd ?? bodyText.length
    const before = bodyText.slice(0, start)
    const after = bodyText.slice(end)
    const needsLeadingBreak = before && !before.endsWith('\n\n')
    const needsTrailingBreak = after && !after.startsWith('\n\n')
    onChange(`${before}${needsLeadingBreak ? '\n\n' : ''}${insertion}${needsTrailingBreak ? '\n\n' : ''}${after}`)
  }

  return (
    <label className="btn btn-ghost insert-image-btn">
      {uploading ? 'Uploading…' : 'Insert image'}
      <input type="file" accept={IMAGE_ACCEPT} onChange={handleUpload(insertImage)} disabled={uploading} hidden />
    </label>
  )
}

/** `readingTime` comes from useReadingTimeInput; `content` is the parsed body. */
export function ReadingTimeField({ readingTime, content }) {
  return (
    <label className="field reading-time-field">
      <span>Reading time (minutes)</span>
      <div className="reading-time-row">
        <input
          type="number"
          min="1"
          value={readingTime.value}
          onChange={(event) => readingTime.change(event.target.value)}
        />
        {readingTime.touched && (
          <button type="button" className="comment-action-btn" onClick={() => readingTime.resetToEstimate(content)}>
            Use auto-estimate
          </button>
        )}
      </div>
    </label>
  )
}
