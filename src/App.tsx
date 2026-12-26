import {
  useRef,
  useState,
  useEffect,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import './App.css'
import { words } from './words'

const PROGRESS_KEY = 'mainichi-nihongo-current-progress'

function App() {
  const [current, setCurrent] = useState(() => {
    const saved = localStorage.getItem(PROGRESS_KEY)

    if (saved === null) return 0

    const savedIndex = Number(saved)

    if (
      !Number.isInteger(savedIndex) ||
      savedIndex < 0 ||
      savedIndex >= words.length
    ) {
      return 0
    }

    return savedIndex
  })

  const [showAnswer, setShowAnswer] = useState(false)
  const [eraser, setEraser] = useState(false)

  const canvasRef = useRef<HTMLCanvasElement>(null)
  const drawing = useRef(false)

  const word = words[current]
  const isLastWord = current === words.length - 1

  // 현재 학습 번호 자동 저장
  useEffect(() => {
    localStorage.setItem(PROGRESS_KEY, String(current))
  }, [current])

  function clearCanvas() {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height)
  }

  function moveToNextWord() {
    if (isLastWord) return

    setCurrent(prev => prev + 1)
    setShowAnswer(false)
    clearCanvas()
  }

  function speakWord() {
    if (typeof window.speechSynthesis === 'undefined') {
      alert('이 브라우저에서는 음성 재생을 지원하지 않습니다.')
      return
    }

    window.speechSynthesis.cancel()

    const utterance = new SpeechSynthesisUtterance(
      word.hiragana || word.answer
    )

    utterance.lang = 'ja-JP'
    utterance.rate = 1.1

    window.speechSynthesis.speak(utterance)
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
    event.preventDefault()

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

    event.preventDefault()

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
        <h1>日本語を書いてみよう</h1>
      </header>

      <section className="word-card">
        <div className="word-top">
          <span>{word.level}</span>
          <span>{current + 1} / {words.length}</span>
        </div>

        <div className="word-prompt">
          <h2 className="meaning">{word.meaning}</h2>
        </div>

        <div className="example-area">
          <p>
            {showAnswer
              ? word.example
              : word.example.replace(word.blank || word.answer, '＿＿＿＿')}
          </p>

          <p className="translation">{word.translation}</p>
        </div>

        <h3 className="writing-title">직접 써보기</h3>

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

        <div className="actions">
          <button onClick={speakWord} className="hint-button">
            발음하기
          </button>

          <button
            onClick={() => setShowAnswer(prev => !prev)}
            className="answer-button"
          >
            {showAnswer ? '정답 숨기기' : '정답 보기'}
          </button>

          <button
            onClick={moveToNextWord}
            className="pass-button"
            disabled={isLastWord}
          >
            {isLastWord ? '학습 완료' : '다음 단어'}
          </button>
        </div>

        {isLastWord && (
          <p className="completion-message">
            마지막 단어까지 학습했어요. 전체 {words.length}개 단어를 모두 확인했습니다.
          </p>
        )}

        <div className="bottom-info">
          <span>전체 단어: {words.length}개</span>
          <span>현재 순서: {current + 1}번째</span>
        </div>
      </section>
    </main>
  )
}

export default App
