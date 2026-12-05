import { Component } from 'react'
import { captureError } from '@/services/errorMonitoring.js'

export default class ErrorBoundary extends Component {
  state = { hasError: false }
  static getDerivedStateFromError() {
    return { hasError: true }
  }
  componentDidCatch(error) {
    captureError(error)
  }
  render() {
    if (this.state.hasError)
      return (
        <main id="main" className="mx-auto max-w-xl px-5 py-24 text-center">
          <h1 className="text-2xl font-bold">{this.props.title}</h1>
          <p className="mt-3 text-muted">{this.props.message}</p>
          <button
            className="mt-5 rounded-xl bg-leaf-700 px-4 py-2 text-white"
            onClick={() => window.location.reload()}
          >
            {this.props.retryLabel}
          </button>
        </main>
      )
    return this.props.children
  }
}
