import { supabase, getSession } from '../lib/supabase'
import { createShapeId } from 'tldraw'
import { PERSONALITY_PROMPT } from '../prompts/personality'
import { GENERATION_PROMPT } from '../prompts/generation'

// Get the Supabase Functions URL
const FUNCTIONS_URL = import.meta.env.VITE_SUPABASE_URL?.replace('.supabase.co', '.supabase.co/functions/v1') || ''

// Combine personality and generation prompts
const SYSTEM_PROMPT = `You are an AI assistant that helps users create both shapes and interactive web components on a tldraw canvas.

${PERSONALITY_PROMPT}

${GENERATION_PROMPT}`;

/**
 * Call the AI proxy Edge Function
 */
async function callAIProxy(options) {
  const session = await getSession()
  if (!session?.access_token) {
    throw new Error('Not authenticated. Please sign in.')
  }

  const response = await fetch(`${FUNCTIONS_URL}/ai-proxy`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${session.access_token}`,
    },
    body: JSON.stringify(options),
  })

  const data = await response.json()

  if (!response.ok) {
    if (response.status === 402) {
      throw new Error('API key required. Please add your Anthropic API key in Account Settings.')
    }
    throw new Error(data.error || 'AI request failed')
  }

  return data
}

/**
 * Process a user message with Claude and get actions to perform
 * @param {string} userMessage - The user's message
 * @param {Array} conversationHistory - Previous messages
 * @param {string} model - Model ID
 * @param {string} provider - Provider name ('anthropic', 'openai', 'google')
 */
export async function processWithAgent(
  userMessage,
  conversationHistory = [],
  model = 'claude-sonnet-4-5-20250929',
  provider = 'anthropic'
) {
  try {
    // Build conversation with history
    const messages = [
      ...conversationHistory.map(msg => ({
        role: msg.role,
        content: msg.content
      })),
      {
        role: 'user',
        content: userMessage
      }
    ];

    // Call AI via Edge Function
    const response = await callAIProxy({
      action: 'chat',
      system: SYSTEM_PROMPT,
      messages: messages,
      model,
      maxTokens: 4096,
      provider
    })

    // Extract the response
    const assistantMessage = response.content

    // Try to parse as JSON - strip markdown code fences if present
    let actions;
    try {
      let jsonContent = assistantMessage.trim();
      // Remove markdown code fences (```json ... ``` or ``` ... ```)
      // Use [\s\S]* to match everything including newlines after closing fence
      if (jsonContent.startsWith('```json')) {
        jsonContent = jsonContent.replace(/^```json\s*/, '').replace(/\s*```[\s\S]*$/, '');
      } else if (jsonContent.startsWith('```')) {
        jsonContent = jsonContent.replace(/^```\s*/, '').replace(/\s*```[\s\S]*$/, '');
      }
      console.log('Parsing JSON (non-stream):', jsonContent.substring(0, 100) + '...');
      actions = JSON.parse(jsonContent);
      // Ensure it's always an array
      if (!Array.isArray(actions)) {
        actions = [actions];
      }
      console.log('Parsed actions (non-stream):', actions);
    } catch (e) {
      console.error('JSON parse error (non-stream):', e.message);
      // If not JSON, treat as a message
      actions = [{
        action: 'message',
        text: assistantMessage
      }];
    }

    return {
      success: true,
      actions,
      rawResponse: assistantMessage
    };
  } catch (error) {
    console.error('Agent error:', error);
    return {
      success: false,
      error: error.message,
      actions: [{
        action: 'message',
        text: `Sorry, I encountered an error: ${error.message}`
      }]
    };
  }
}

/**
 * Process user message with AI streaming
 * @param {string} userMessage - The user's message
 * @param {Array} conversationHistory - Previous messages
 * @param {Object} callbacks - Event callbacks
 * @param {string} model - Model ID
 * @param {string} provider - Provider name ('anthropic', 'openai', 'google')
 */
export async function processWithAgentStream(
  userMessage,
  conversationHistory = [],
  callbacks = {},
  model = 'claude-sonnet-4-5-20250929',
  provider = 'anthropic'
) {
  const {
    onThinkingStart,
    onThinkingDelta,
    onTextDelta,
    onDone,
    onError
  } = callbacks

  try {
    const messages = [
      ...conversationHistory.map(msg => ({
        role: msg.role,
        content: msg.textContent || msg.content
      })),
      {
        role: 'user',
        content: userMessage
      }
    ]

    const session = await getSession()
    if (!session?.access_token) {
      throw new Error('Not authenticated. Please sign in.')
    }

    const response = await fetch(`${FUNCTIONS_URL}/ai-proxy`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({
        action: 'chat',
        stream: true,
        system: SYSTEM_PROMPT,
        messages,
        model,
        provider,
        maxTokens: 4096
      })
    })

    if (!response.ok) {
      const data = await response.json()
      if (response.status === 402) {
        throw new Error('API key required. Please add your API key in Account Settings.')
      }
      throw new Error(data.error || 'Streaming request failed')
    }

    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''

    let thinkingContent = ''
    let textContent = ''
    let usage = null

    // Set timeout for network issues
    const timeoutId = setTimeout(() => {
      onError?.('Request timeout - please try again')
      reader.cancel()
    }, 60000) // 60s timeout

    try {
      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')

        // Keep incomplete line in buffer
        buffer = lines.pop() || ''

        for (let i = 0; i < lines.length; i++) {
          const line = lines[i]

          if (line.startsWith('event: ')) {
            const event = line.slice(7).trim()
            const nextLine = lines[i + 1]

            if (nextLine?.startsWith('data: ')) {
              const dataStr = nextLine.slice(6).trim()

              try {
                const data = JSON.parse(dataStr)

                switch (event) {
                  case 'thinking_start':
                    onThinkingStart?.()
                    break

                  case 'thinking_delta':
                    thinkingContent += data.thinking || ''
                    onThinkingDelta?.(data.thinking || '', thinkingContent)
                    break

                  case 'text_delta':
                    textContent += data.text || ''
                    onTextDelta?.(data.text || '', textContent)
                    break

                  case 'usage':
                    usage = data
                    break

                  case 'done':
                    onDone?.({
                      thinkingContent,
                      textContent,
                      usage
                    })
                    break

                  case 'error':
                    onError?.(data.error)
                    break
                }
              } catch (e) {
                console.error('Error parsing SSE data:', e)
              }

              // Skip the data line we just processed
              i++
            }
          }
        }
      }

      clearTimeout(timeoutId)
    } catch (error) {
      clearTimeout(timeoutId)
      throw error
    }

    // Parse actions from final text
    let actions
    try {
      // Strip markdown code fences if present
      let jsonText = textContent.trim()
      if (jsonText.startsWith('```json')) {
        jsonText = jsonText.replace(/^```json\s*/, '').replace(/\s*```[\s\S]*$/, '')
      } else if (jsonText.startsWith('```')) {
        jsonText = jsonText.replace(/^```\s*/, '').replace(/\s*```[\s\S]*$/, '')
      }

      console.log('Parsing JSON:', jsonText.substring(0, 100) + '...')
      actions = JSON.parse(jsonText)
      if (!Array.isArray(actions)) {
        actions = [actions]
      }
      console.log('Parsed actions:', actions)
    } catch (e) {
      console.error('JSON parse error:', e.message)
      // If not JSON, treat as a message
      actions = [{
        action: 'message',
        text: textContent
      }]
    }

    return {
      success: true,
      actions,
      thinkingContent,
      textContent,
      rawResponse: textContent
    }

  } catch (error) {
    console.error('Streaming error:', error)
    onError?.(error.message)
    return {
      success: false,
      error: error.message,
      actions: [{
        action: 'message',
        text: `Sorry, I encountered an error: ${error.message}`
      }]
    }
  }
}

/**
 * Execute actions on the tldraw editor
 */
export function executeActions(actions, editor) {
  if (!editor || !actions) return [];

  const results = [];
  const viewport = editor.getViewportPageBounds();
  const centerX = viewport.x + viewport.w / 2;
  const centerY = viewport.y + viewport.h / 2;
  
  // Track created shape IDs to select/zoom to them later
  const createdShapeIds = [];

  console.log('Executing actions:', actions);
  console.log('Viewport center:', { centerX, centerY });

  for (const action of actions) {
    try {
      switch (action.action) {
        case 'create_iframe':
          const iframeId = createIframe(action, editor, centerX, centerY);
          if (iframeId) createdShapeIds.push(iframeId);
          results.push({ success: true, action: 'create_iframe', type: action.type });
          break;

        case 'update_iframe':
          const shapeToUpdate = action.shape_id;
          if (shapeToUpdate && action.html) {
            try {
              // Find and update the existing shape
              const existingShape = editor.getShape(shapeToUpdate);
              if (existingShape && existingShape.type === 'html') {
                editor.updateShape({
                  id: shapeToUpdate,
                  type: 'html',
                  props: {
                    ...existingShape.props,
                    html: action.html
                  }
                });
                console.log('Updated iframe shape:', shapeToUpdate);
                results.push({ success: true, action: 'update_iframe', shape_id: shapeToUpdate });
              } else {
                console.warn('Shape not found or not html type:', shapeToUpdate);
                results.push({ success: false, action: 'update_iframe', error: 'Shape not found' });
              }
            } catch (err) {
              console.error('Error updating iframe:', err);
              results.push({ success: false, action: 'update_iframe', error: err.message });
            }
          } else {
            console.warn('Missing shape_id or html for update_iframe');
            results.push({ success: false, action: 'update_iframe', error: 'Missing shape_id or html' });
          }
          break;

        case 'create_shape':
          const shapeId = createShape(action, editor, centerX, centerY);
          if (shapeId) createdShapeIds.push(shapeId);
          results.push({ success: true, action: 'create_shape', type: action.type });
          break;

        case 'create_text':
          const textId = createText(action, editor, centerX, centerY);
          if (textId) createdShapeIds.push(textId);
          results.push({ success: true, action: 'create_text' });
          break;

        case 'create_multiple':
          if (action.shapes) {
            executeActions(action.shapes, editor);
          }
          results.push({ success: true, action: 'create_multiple', count: action.shapes?.length });
          break;

        case 'clear_canvas':
          const allShapes = editor.getCurrentPageShapes();
          editor.deleteShapes(allShapes.map(s => s.id));
          results.push({ success: true, action: 'clear_canvas' });
          break;

        case 'message':
          results.push({ success: true, action: 'message', text: action.text });
          break;

        default:
          console.warn('Unknown action:', action);
      }
    } catch (error) {
      console.error('Error executing action:', error);
      results.push({ success: false, error: error.message });
    }
  }

  // After creating shapes, zoom to show them
  if (createdShapeIds.length > 0) {
    console.log('Created shapes:', createdShapeIds);
    // Select the created shapes
    editor.select(...createdShapeIds);
    // Zoom to fit the selection with some padding
    editor.zoomToSelection({ animation: { duration: 200 } });
  }

  return results;
}

function createShape(action, editor, centerX, centerY) {
  const x = centerX + (action.x || 0);
  const y = centerY + (action.y || 0);
  const id = createShapeId();

  switch (action.type) {
    case 'rectangle':
      editor.createShape({
        id,
        type: 'geo',
        x: x - (action.width || 100) / 2,
        y: y - (action.height || 100) / 2,
        opacity: 1,
        props: {
          geo: 'rectangle',
          w: action.width || 100,
          h: action.height || 100,
          color: action.color || 'blue',
          fill: 'solid'
        }
      });
      return id;

    case 'circle':
      const radius = action.radius || 50;
      editor.createShape({
        id,
        type: 'geo',
        x: x - radius,
        y: y - radius,
        opacity: 1,
        props: {
          geo: 'ellipse',
          w: radius * 2,
          h: radius * 2,
          color: action.color || 'blue',
          fill: 'solid'
        }
      });
      return id;

    case 'triangle':
      const size = action.size || 100;
      editor.createShape({
        id,
        type: 'geo',
        x: x - size / 2,
        y: y - size / 2,
        opacity: 1,
        props: {
          geo: 'triangle',
          w: size,
          h: size,
          color: action.color || 'blue',
          fill: 'solid'
        }
      });
      return id;

    case 'hexagon':
      const hexSize = action.size || 100;
      editor.createShape({
        id,
        type: 'geo',
        x: x - hexSize / 2,
        y: y - hexSize / 2,
        opacity: 1,
        props: {
          geo: 'hexagon',
          w: hexSize,
          h: hexSize,
          color: action.color || 'blue',
          fill: 'solid'
        }
      });
      return id;

    case 'line':
      editor.createShape({
        id,
        type: 'line',
        x: centerX + (action.x1 || 0),
        y: centerY + (action.y1 || 0),
        props: {
          points: {
            a: { x: 0, y: 0 },
            b: { x: (action.x2 || 100) - (action.x1 || 0), y: (action.y2 || 0) - (action.y1 || 0) }
          },
          color: action.color || 'black'
        }
      });
      return id;
  }
  return null;
}

function createText(action, editor, centerX, centerY) {
  const x = centerX + (action.x || 0);
  const y = centerY + (action.y || 0);
  const id = createShapeId();

  editor.createShape({
    id,
    type: 'text',
    x: x - 50,
    y: y - 20,
    props: {
      text: action.text || 'Hello!',
      size: action.size || 'l',
      color: action.color || 'black'
    }
  });
  return id;
}

function createIframe(action, editor, centerX, centerY) {
  // Determine size based on type
  const isMobile = action.type === 'mobile';
  const width = action.width || (isMobile ? 375 : 1200);
  const height = action.height || (isMobile ? 667 : 800);

  const x = centerX + (action.x || 0) - width / 2;
  const y = centerY + (action.y || 0) - height / 2;
  const id = createShapeId();

  console.log('createIframe called:', {
    type: action.type,
    width, height, x, y,
    id,
    htmlLength: action.html?.length || 0
  });

  // Create the custom HTML shape
  try {
    editor.createShape({
      id,
      type: 'html',
      x,
      y,
      props: {
        w: width,
        h: height,
        html: action.html,
      }
    });
    console.log('Shape created successfully with id:', id);
  } catch (err) {
    console.error('Error in editor.createShape:', err);
    throw err;
  }
  return id;
}

/**
 * Generate 3 design iterations/variations of the given HTML - one at a time
 * @param {string} originalHtml - The original HTML to iterate on
 * @param {function} onVariation - Callback called with (html, index) for each variation as it's ready
 */
export async function iterateDesign(originalHtml, onVariation) {
  console.log('iterateDesign: Starting with HTML length:', originalHtml?.length || 0);

  // Style eras to randomly pick from
  const styleEras = [
    {
      name: 'MODERN FLAT',
      description: 'Clean lines, solid colors, no shadows or minimal shadows, geometric shapes, bold typography, lots of whitespace'
    },
    {
      name: 'SOFT NEUMORPHIC',
      description: 'Soft inset and outset shadows creating depth, muted background colors, pillowy buttons and inputs, subtle 3D effect without harsh contrasts'
    },
    {
      name: 'GLASSMORPHISM',
      description: 'Frosted glass effect with backdrop-filter blur, semi-transparent backgrounds (rgba), subtle borders, layered depth, works best on colorful or gradient backgrounds'
    }
  ];

  // Color palette approaches
  const colorApproaches = [
    {
      name: 'DARK MODE',
      description: 'Dark background (#0a0a0a to #1a1a1a range), light text, subtle borders, accent colors that pop against dark'
    },
    {
      name: 'LIGHT + WARM ACCENT',
      description: 'Light/white background, warm accent color (coral, orange, amber, terracotta), monochrome grays for secondary elements'
    },
    {
      name: 'BRAND-STYLE (MINIMAL)',
      description: 'Inspired by Linear/Vercel/Stripe aesthetic - very refined, one primary accent color, excellent typography hierarchy, sophisticated and professional'
    }
  ];

  // Layout variations
  const layoutApproaches = [
    {
      name: 'COMPACT DENSITY',
      description: 'Tighter spacing, smaller padding, more content visible at once, efficient use of space'
    },
    {
      name: 'SPACIOUS/AIRY',
      description: 'Generous whitespace, larger padding, breathing room between elements, relaxed feel'
    },
    {
      name: 'ASYMMETRIC/OFFSET',
      description: 'Off-center alignments, varied column widths, intentional visual imbalance that still feels harmonious'
    }
  ];

  // Shuffle arrays to get random combinations
  const shuffled = (arr) => [...arr].sort(() => Math.random() - 0.5);
  const pickedEras = shuffled(styleEras);
  const pickedColors = shuffled(colorApproaches);
  const pickedLayouts = shuffled(layoutApproaches);

  const variations = [];

  for (let i = 0; i < 3; i++) {
    const era = pickedEras[i];
    const color = pickedColors[i];
    const layout = pickedLayouts[i];

    console.log(`iterateDesign: Starting variation ${i + 1} - ${era.name} / ${color.name} / ${layout.name}`);

    const prompt = `You are an expert UI/UX designer. Create a distinct variation of this HTML component.

ORIGINAL HTML:
${originalHtml}

CREATE VARIATION #${i + 1} WITH THESE CHARACTERISTICS:

STYLE ERA - ${era.name}:
${era.description}

COLOR PALETTE - ${color.name}:
${color.description}

LAYOUT DENSITY - ${layout.name}:
${layout.description}

DESIGN RULES:
- Rearrange the layout if it improves the design (move elements, change alignment, restructure sections)
- Keep all original content and functionality intact
- Use a cohesive color palette (2-3 colors max plus neutrals)
- Typography should have clear hierarchy (vary font sizes and weights)
- AVOID: neon colors, garish combinations, excessive decoration, cluttered layouts
- Make this variation DISTINCTLY DIFFERENT from a basic interpretation

TECHNICAL REQUIREMENTS:
- Complete self-contained HTML with all CSS inline or in <style> tags
- Include <!DOCTYPE html> and proper HTML structure
- Must be production-ready quality

Respond with ONLY the HTML code. No explanation, no markdown fences, just HTML starting with <!DOCTYPE html>`;

    try {
      console.log(`iterateDesign: Calling AI proxy for variation ${i + 1}...`);
      const response = await callAIProxy({
        action: 'iterate',
        messages: [{
          role: 'user',
          content: prompt
        }],
        model: 'claude-sonnet-4-5-20250929',
        maxTokens: 4000,
        provider: 'anthropic'
      })

      console.log(`iterateDesign: Got response for variation ${i + 1}:`, response ? 'success' : 'empty');

      if (!response || !response.content) {
        console.error(`iterateDesign: No content in response for variation ${i + 1}`, response);
        throw new Error('No content in AI response');
      }

      let html = response.content.trim();
      
      // Clean up any markdown code blocks if present
      if (html.startsWith('```')) {
        html = html.replace(/^```html?\n?/, '').replace(/\n?```$/, '');
      }
      
      console.log(`iterateDesign: Variation ${i + 1} HTML length: ${html.length} chars`);
      variations.push(html);

      // Call the callback immediately when this variation is ready
      if (onVariation) {
        console.log(`iterateDesign: Calling onVariation callback for ${i + 1}`);
        onVariation(html, i);
      }
    } catch (error) {
      console.error(`iterateDesign: Error generating variation ${i + 1}:`, error);
      
      // Use fallback for this variation
      const fallbackStyles = ['flat-light', 'neumorphic', 'dark-mode'];
      const fallbackHtml = createFallbackVariation(originalHtml, fallbackStyles[i]);
      variations.push(fallbackHtml);
      
      if (onVariation) {
        onVariation(fallbackHtml, i);
      }
    }
  }

  return variations;
}

// Fallback function to create simple style variations
function createFallbackVariation(html, style) {
  const styleOverrides = {
    'flat-light': `
      body { background: #ffffff !important; color: #111 !important; }
      * { border-radius: 6px !important; box-shadow: none !important; }
      button { background: #111 !important; color: white !important; border: none !important; padding: 10px 20px !important; }
      input { border: 2px solid #e5e5e5 !important; background: white !important; padding: 10px !important; }
    `,
    'neumorphic': `
      body { background: #e0e5ec !important; color: #333 !important; }
      * { border-radius: 12px !important; }
      button { background: #e0e5ec !important; color: #333 !important; border: none !important; box-shadow: 6px 6px 12px #b8bec7, -6px -6px 12px #ffffff !important; }
      input { background: #e0e5ec !important; border: none !important; box-shadow: inset 4px 4px 8px #b8bec7, inset -4px -4px 8px #ffffff !important; }
    `,
    'dark-mode': `
      body { background: #0f0f0f !important; color: #fafafa !important; }
      * { border-radius: 8px !important; }
      button { background: #2563eb !important; color: white !important; border: none !important; }
      input { background: #1a1a1a !important; border: 1px solid #333 !important; color: white !important; }
    `
  };

  // Inject style overrides into the HTML
  const styleTag = `<style>${styleOverrides[style]}</style>`;
  
  if (html.includes('</head>')) {
    return html.replace('</head>', styleTag + '</head>');
  } else if (html.includes('<body')) {
    return html.replace('<body', styleTag + '<body');
  } else {
    return styleTag + html;
  }
}