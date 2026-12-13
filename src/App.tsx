
import {
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import './App.css'
import { words, type Word } from './words'




function makeDailyWords(savedIds: number[]): Word[] {
  const selectLevel = (level: 'N2' | 'N3') => {
    const levelWords = words.filter(word => word.level === level)
    const savedWords = levelWords.filter(word => savedIds.includes(word.id))
    const otherWords = levelWords.filter(word => !savedIds.includes(word.id))
    return [...savedWords, ...otherWords].slice(0, 5)
  }

  return [...selectLevel('N2'), ...selectLevel('N3')]
}

function App() {
const [saved, setSaved] = useState<number[]>(() => {
  try {
    const stored = localStorage.getItem('mainichi-saved-words')
    if (!stored) return []

    const parsed = JSON.parse(stored)

    if (!Array.isArray(parsed)) return []

    return parsed.map(Number).filter(id =>
      words.some(word => word.id === id)
    )
  } catch {
    return []
  }
})

  // 학습 순서는 앱을 열 때 한 번 정하고, 학습 중에는 유지합니다.
  const [dailyWords] = useState<Word[]>(() => makeDailyWords(saved))

  const [current, setCurrent] = useState(0)
  const [showHint, setShowHint] = useState(false)
  const [showAnswer, setShowAnswer] = useState(false)
  const [passed, setPassed] = useState<number[]>([])
  const [showSavedList, setShowSavedList] = useState(false)
  const [selectedSaved, setSelectedSaved] = useState<number[]>([])
  const [eraser, setEraser] = useState(false)

  const canvasRef = useRef<HTMLCanvasElement>(null)
  const drawing = useRef(false)

  const word = dailyWords[current]
  const savedWords = words.filter(w => saved.includes(w.id))

  useEffect(() => {
    localStorage.setItem('mainichi-saved-words', JSON.stringify(saved))
  }, [saved])

  function clearCanvas() {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height)
  }

  function nextWord() {
    setCurrent(prev => (prev + 1) % dailyWords.length)
    setShowHint(false)
    setShowAnswer(false)
    clearCanvas()
  }

  function saveWord() {
    setSaved(prev => prev.includes(word.id) ? prev : [...prev, word.id])
    nextWord()
  }

  function passWord() {
    setPassed(prev => prev.includes(word.id) ? prev : [...prev, word.id])
    nextWord()
  }

  function toggleSelection(id: number) {
    setSelectedSaved(prev =>
      prev.includes(id)
        ? prev.filter(item => item !== id)
        : [...prev, id]
    )
  }

  function deleteSelected() {
    setSaved(prev => prev.filter(id => !selectedSaved.includes(id)))
    setSelectedSaved([])
  }

  function reviewWord(id: number) {
    const index = dailyWords.findIndex(w => w.id === id)

    if (index === -1) {
      const originalIndex = words.findIndex(w => w.id === id)
      if (originalIndex === -1) return
      setCurrent(originalIndex)
    } else {
      setCurrent(index)
    }

    setShowHint(false)
    setShowAnswer(false)
    setShowSavedList(false)
    clearCanvas()
  }

  function getPosition(event: ReactPointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current
    if (!canvas) return null

    const rect = canvas.getBoundingClientRect()

    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    }
  }

  function startDrawing(event: ReactPointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    const pos = getPosition(event)

    if (!canvas || !ctx || !pos) return

    drawing.current = true
    canvas.setPointerCapture(event.pointerId)
    ctx.beginPath()
    ctx.moveTo(pos.x, pos.y)
  }

  function draw(event: ReactPointerEvent<HTMLCanvasElement>) {
    if (!drawing.current) return

    const ctx = canvasRef.current?.getContext('2d')
    const pos = getPosition(event)

    if (!ctx || !pos) return

    ctx.lineWidth = eraser ? 18 : 3
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.strokeStyle = eraser ? '#ffffff' : '#222222'
    ctx.lineTo(pos.x, pos.y)
    ctx.stroke()
  }

  function stopDrawing() {
    drawing.current = false
  }

  if (!word) return null

  return (
    <main className="app-container">
      <header className="app-header">
        <h1>매일 일본어 써보기</h1>
        <p>하루 10개 일본어 단어 필기 연습</p>
      </header>

      <section className="word-card">
        <div className="word-top">
          <span>{word.level}</span>
          <span>{current + 1} / {dailyWords.length}</span>
        </div>

        <h2 className="meaning">{word.meaning}</h2>

        <div className="answer-area">
          {showAnswer
            ? <strong>{word.answer}</strong>
            : <strong className="blank-answer">＿＿＿＿＿＿</strong>}
        </div>

        <div className="example-area">
          <p>
            {showAnswer
              ? word.example
              : word.example.replace(word.blank || word.answer, '＿＿＿＿')}
          </p>
          <p className="translation">{word.translation}</p>
        </div>

        {showHint && (
          <p className="hint-text">{word.hiragana}</p>
        )}

        <h3>직접 써보기</h3>

        <canvas
          ref={canvasRef}
          className="writing-canvas"
          width={900}
          height={300}
          onPointerDown={startDrawing}
          onPointerMove={draw}
          onPointerUp={stopDrawing}
          onPointerCancel={stopDrawing}
          onPointerLeave={stopDrawing}
        />

        <div className="canvas-tools">
          <button
            className={!eraser ? 'tool-active' : ''}
            onClick={() => setEraser(false)}
          >
            펜
          </button>
          <button
            className={eraser ? 'tool-active' : ''}
            onClick={() => setEraser(true)}
          >
            지우개
          </button>
          <button onClick={clearCanvas}>전체 지우기</button>
        </div>

        {showAnswer && (
          <div className="actions">
            <button onClick={saveWord}>저장</button>
            <button onClick={passWord}>다음으로</button>
          </div>
        )}

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
            gap: '10px',
            marginTop: '22px',
            width: '100%',
          }}
        >
          <button
            onClick={() => setShowHint(!showHint)}
            style={{ width: '100%', minHeight: '48px' }}
          >
            {showHint ? '힌트 숨기기' : '히라가나 힌트'}
          </button>

          <button
            onClick={() => setShowAnswer(!showAnswer)}
            style={{ width: '100%', minHeight: '48px' }}
          >
            {showAnswer ? '정답 숨기기' : '정답 보기'}
          </button>

          <button
            onClick={nextWord}
            style={{ width: '100%', minHeight: '48px' }}
          >
            다음 단어
          </button>

          <button
            onClick={() => setShowSavedList(true)}
            style={{ width: '100%', minHeight: '48px' }}
          >
            저장 목록 ({saved.length})
          </button>
        </div>

        <div className="bottom-info">
          <span>저장한 단어: {saved.length}개</span>
          <span>넘긴 단어: {passed.length}개</span>
        </div>
      </section>

      {showSavedList && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.45)',
            zIndex: 1000,
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            padding: '16px',
          }}
        >
          <section
            style={{
              background: 'white',
              width: '100%',
              maxWidth: '420px',
              maxHeight: '80vh',
              overflowY: 'auto',
              borderRadius: '16px',
              padding: '22px',
              boxSizing: 'border-box',
            }}
          >
            <h2 style={{ marginTop: 0 }}>저장 단어 목록</h2>

            {savedWords.length === 0 ? (
              <p>저장된 단어가 없습니다.</p>
            ) : (
              savedWords.map(item => (
                <div
                  key={item.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    borderBottom: '1px solid #eeeeee',
                    padding: '13px 4px',
                    gap: '12px',
                  }}
                >
                  <button
                    onClick={() => reviewWord(item.id)}
                    style={{
                      border: 'none',
                      background: 'transparent',
                      fontSize: '19px',
                      fontWeight: 600,
                      cursor: 'pointer',
                      padding: '6px',
                      color: '#222222',
                    }}
                  >
                    {item.answer}
                  </button>

                  <label style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <input
                      type="checkbox"
                      checked={selectedSaved.includes(item.id)}
                      onChange={() => toggleSelection(item.id)}
                    />
                    선택
                  </label>
                </div>
              ))
            )}

            <div style={{ display: 'flex', gap: '8px', marginTop: '20px' }}>
              <button
                onClick={deleteSelected}
                disabled={selectedSaved.length === 0}
                style={{ flex: 1 }}
              >
                선택한 단어 삭제
              </button>

              <button
                onClick={() => {
                  setShowSavedList(false)
                  setSelectedSaved([])
                }}
                style={{ flex: 1 }}
              >
                닫기
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  )
}

export default App
