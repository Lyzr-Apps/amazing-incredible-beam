'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card } from '@/components/ui/card'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Badge } from '@/components/ui/badge'
import { MessageCircle, Send, Plus, FileText, Shield, Lock, Search } from 'lucide-react'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
}

interface ChatSession {
  id: string
  title: string
  messages: Message[]
  timestamp: Date
}

interface AgentResponse {
  result: {
    answer: string
    key_points: string[]
    citations: Array<{
      source: string
      reference: string
    }>
    related_topics: string[]
    recommendations: string[]
  }
  status: string
  confidence: number
  metadata: {
    query_type: string
    compliance_areas: string[]
    timestamp: string
  }
}

export default function ComplianceSecurityAnalyzer() {
  const [sessions, setSessions] = useState<ChatSession[]>([])
  const [currentSessionId, setCurrentSessionId] = useState<string>('')
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(true)

  // Initialize first session
  useEffect(() => {
    const initialSession: ChatSession = {
      id: Date.now().toString(),
      title: 'Security Compliance Analysis',
      messages: [],
      timestamp: new Date()
    }
    setSessions([initialSession])
    setCurrentSessionId(initialSession.id)
  }, [])

  const createNewSession = () => {
    const newSession: ChatSession = {
      id: Date.now().toString(),
      title: 'New Security Analysis',
      messages: [],
      timestamp: new Date()
    }
    setSessions(prev => [newSession, ...prev])
    setCurrentSessionId(newSession.id)
    setMessages([])
  }

  const switchSession = (sessionId: string) => {
    const session = sessions.find(s => s.id === sessionId)
    if (session) {
      setCurrentSessionId(sessionId)
      setMessages(session.messages)
    }
  }

  const updateSessionMessages = (sessionId: string, newMessages: Message[]) => {
    setSessions(prev => prev.map(session =>
      session.id === sessionId
        ? { ...session, messages: newMessages }
        : session
    ))
  }

  const sendMessage = async () => {
    if (!input.trim() || isLoading) return

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input,
      timestamp: new Date()
    }

    const newMessages = [...messages, userMessage]
    setMessages(newMessages)
    updateSessionMessages(currentSessionId, newMessages)
    setInput('')
    setIsLoading(true)

    try {
      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: input,
          agent_id: '693fbc0511f992bd361d4cc3',
          user_id: 'user-' + currentSessionId,
          session_id: currentSessionId
        })
      })

      const data = await response.json()

      if (data.success && data.response) {
        const agentResponse: AgentResponse = data.response
        const assistantMessage: Message = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: JSON.stringify(agentResponse),
          timestamp: new Date()
        }

        const updatedMessages = [...newMessages, assistantMessage]
        setMessages(updatedMessages)
        updateSessionMessages(currentSessionId, updatedMessages)
      }
    } catch (error) {
      console.error('Error calling agent:', error)
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: JSON.stringify({
          result: {
            answer: 'I apologize, but I encountered an error while processing your request. Please try again.',
            key_points: [],
            citations: [],
            related_topics: [],
            recommendations: ['Please retry your question']
          },
          status: 'error',
          confidence: 0,
          metadata: {
            query_type: 'error',
            compliance_areas: [],
            timestamp: new Date().toISOString()
          }
        }),
        timestamp: new Date()
      }

      const updatedMessages = [...newMessages, errorMessage]
      setMessages(updatedMessages)
      updateSessionMessages(currentSessionId, updatedMessages)
    } finally {
      setIsLoading(false)
    }
  }

  const formatAgentResponse = (content: string) => {
    try {
      const response: AgentResponse = JSON.parse(content)
      return response
    } catch {
      return null
    }
  }

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Sidebar */}
      <div className={`${sidebarOpen ? 'w-80' : 'w-0'} transition-all duration-300 bg-white border-r border-gray-200 flex flex-col overflow-hidden`}>
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center gap-2 mb-4">
            <Shield className="h-6 w-6 text-blue-900" />
            <h1 className="text-xl font-bold text-gray-900">Security Analyzer</h1>
          </div>
          <Button
            onClick={createNewSession}
            className="w-full bg-blue-900 hover:bg-blue-800 text-white"
          >
            <Plus className="h-4 w-4 mr-2" />
            New Chat
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto">
          <div className="p-4">
            <h3 className="text-sm font-medium text-gray-500 mb-3">Recent Conversations</h3>
            {sessions.map(session => (
              <div
                key={session.id}
                onClick={() => switchSession(session.id)}
                className={`p-3 rounded-lg cursor-pointer mb-2 transition-colors ${
                  currentSessionId === session.id
                    ? 'bg-blue-50 border border-blue-200'
                    : 'bg-gray-50 hover:bg-gray-100'
                }`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <MessageCircle className="h-4 w-4 text-gray-500" />
                  <span className="text-sm font-medium text-gray-900 truncate">
                    {session.title}
                  </span>
                </div>
                <p className="text-xs text-gray-500">
                  {session.messages.length} messages
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="bg-white border-b border-gray-200 px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSidebarOpen(!sidebarOpen)}
              >
                {sidebarOpen ? '←' : '→'}
              </Button>
              <div>
                <h2 className="text-lg font-semibold text-gray-900">
                  Compliance & Security Analyzer
                </h2>
                <p className="text-sm text-gray-500">
                  Ask questions about security policies, compliance requirements, and best practices
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Lock className="h-4 w-4 text-gray-400" />
              <span className="text-sm text-gray-500">Secure</span>
            </div>
          </div>
        </div>

        {/* Chat Messages */}
        <div className="flex-1 overflow-y-auto">
          <div className="max-w-4xl mx-auto p-6">
            {messages.length === 0 ? (
              <Card className="p-8 mb-6 bg-white border border-gray-200">
                <div className="text-center">
                  <Shield className="h-12 w-12 text-blue-900 mx-auto mb-4" />
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">
                    Welcome to Compliance & Security Analyzer
                  </h3>
                  <p className="text-gray-600 mb-6">
                    Ask questions about security policies, compliance requirements, data protection standards,
                    and security best practices. I'll search our documentation to provide comprehensive answers with citations.
                  </p>

                  <div className="text-left bg-gray-50 p-4 rounded-lg mb-6">
                    <h4 className="font-medium text-gray-900 mb-2">Example Questions:</h4>
                    <ul className="text-sm text-gray-600 space-y-1">
                      <li>• What are the data encryption requirements?</li>
                      <li>• Explain the authentication protocols</li>
                      <li>• What compliance standards does Lyzr follow?</li>
                      <li>• How is data protected at rest?</li>
                      <li>• What are the access control policies?</li>
                    </ul>
                  </div>
                </div>
              </Card>
            ) : (
              <div className="space-y-6">
                {messages.map((message) => {
                  if (message.role === 'user') {
                    return (
                      <div key={message.id} className="flex justify-end">
                        <div className="max-w-2xl">
                          <div className="bg-blue-900 text-white rounded-lg px-4 py-3">
                            {message.content}
                          </div>
                          <p className="text-xs text-gray-500 mt-1 text-right">
                            {message.timestamp.toLocaleTimeString()}
                          </p>
                        </div>
                      </div>
                    )
                  } else {
                    const response = formatAgentResponse(message.content)
                    if (!response) return null

                    return (
                      <div key={message.id} className="flex justify-start">
                        <div className="max-w-2xl">
                          <Card className="bg-white border border-gray-200">
                            <div className="p-4">
                              <div className="flex items-center gap-2 mb-3">
                                <FileText className="h-4 w-4 text-blue-900" />
                                <span className="text-sm font-medium text-gray-900">Security Analyzer</span>
                                <Badge variant="secondary" className="text-xs">
                                  {response.metadata.query_type}
                                </Badge>
                              </div>

                              <div className="prose prose-sm max-w-none text-gray-900 mb-4">
                                {response.result.answer.split('\n').map((line, i) => (
                                  <p key={i} className="mb-2">{line}</p>
                                ))}
                              </div>

                              {response.result.key_points.length > 0 && (
                                <div className="mb-4">
                                  <h4 className="font-medium text-gray-900 mb-2">Key Points:</h4>
                                  <ul className="list-disc list-inside text-sm text-gray-600 space-y-1">
                                    {response.result.key_points.map((point, i) => (
                                      <li key={i}>{point}</li>
                                    ))}
                                  </ul>
                                </div>
                              )}

                              {response.result.citations.length > 0 && (
                                <div className="mb-4">
                                  <h4 className="font-medium text-gray-900 mb-2">References:</h4>
                                  <div className="space-y-2">
                                    {response.result.citations.map((citation, i) => (
                                      <div key={i} className="text-xs text-gray-600 bg-gray-50 p-2 rounded">
                                        <strong>{citation.source}:</strong> {citation.reference}
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {response.result.recommendations.length > 0 && (
                                <div className="mb-4">
                                  <h4 className="font-medium text-gray-900 mb-2">Recommendations:</h4>
                                  <ul className="list-disc list-inside text-sm text-gray-600 space-y-1">
                                    {response.result.recommendations.map((rec, i) => (
                                      <li key={i}>{rec}</li>
                                    ))}
                                  </ul>
                                </div>
                              )}

                              {response.result.related_topics.length > 0 && (
                                <div>
                                  <h4 className="font-medium text-gray-900 mb-2">Related Topics:</h4>
                                  <div className="flex flex-wrap gap-2">
                                    {response.result.related_topics.map((topic, i) => (
                                      <Badge key={i} variant="outline" className="text-xs">
                                        {topic}
                                      </Badge>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          </Card>
                          <p className="text-xs text-gray-500 mt-1">
                            {message.timestamp.toLocaleTimeString()}
                          </p>
                        </div>
                      </div>
                    )
                  }
                })}

                {isLoading && (
                  <div className="flex justify-start">
                    <div className="max-w-2xl">
                      <Card className="bg-white border border-gray-200">
                        <div className="p-4">
                          <div className="flex items-center gap-2">
                            <div className="animate-pulse h-4 w-4 bg-blue-900 rounded-full"></div>
                            <span className="text-sm text-gray-500">Analyzing security documentation...</span>
                          </div>
                        </div>
                      </Card>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Input Area */}
        <div className="bg-white border-t border-gray-200 p-6">
          <div className="max-w-4xl mx-auto">
            <div className="flex gap-3">
              <div className="flex-1">
                <Input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask about security policies, compliance requirements, data protection standards..."
                  className="w-full"
                  onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                  disabled={isLoading}
                />
              </div>
              <Button
                onClick={sendMessage}
                disabled={isLoading || !input.trim()}
                className="bg-blue-900 hover:bg-blue-800 text-white"
              >
                <Send className="h-4 w-4" />
              </Button>
            </div>
            <div className="flex items-center justify-between mt-2">
              <p className="text-xs text-gray-500">
                Ask about compliance standards, security policies, data protection, or authentication protocols
              </p>
              <div className="flex items-center gap-2">
                <Search className="h-3 w-3 text-gray-400" />
                <span className="text-xs text-gray-500">Powered by Security Analyzer Agent</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}