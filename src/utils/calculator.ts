const CALCULATOR_FUNCTIONS = ['sqrt', 'sin', 'cos', 'tan', 'ln', 'log', 'abs'] as const

export type CalculatorFunction = typeof CALCULATOR_FUNCTIONS[number]

export type CalculatorAngleMode = 'deg' | 'rad'

export type CalculatorToken =
  | { type: 'number'; value: number }
  | { type: 'constant'; value: number }
  | { type: 'operator'; value: '+' | '-' | '*' | '/' | '^' | '%' | '!' }
  | { type: 'function'; value: CalculatorFunction }
  | { type: 'leftParen' }
  | { type: 'rightParen' }

function isDigit(char: string): boolean {
  return char >= '0' && char <= '9'
}

function isLetter(char: string): boolean {
  return /^[a-z]$/i.test(char)
}

function isPrimaryEnd(token: CalculatorToken): boolean {
  return token.type === 'number' || token.type === 'constant' || token.type === 'rightParen'
}

function isPrimaryStart(token: CalculatorToken): boolean {
  return token.type === 'number'
    || token.type === 'constant'
    || token.type === 'leftParen'
    || token.type === 'function'
}

function tokenize(expression: string): CalculatorToken[] {
  const normalized = expression
    .replace(/[×x]/g, '*')
    .replace(/[÷]/g, '/')
    .replace(/[−–—]/g, '-')
    .replace(/，/g, ',')

  const tokens: CalculatorToken[] = []
  let index = 0

  while (index < normalized.length) {
    const char = normalized[index]

    if (/\s/.test(char)) {
      index += 1
      continue
    }

    if (isDigit(char) || char === '.') {
      const start = index
      let dotCount = 0

      while (index < normalized.length && (isDigit(normalized[index]) || normalized[index] === '.')) {
        if (normalized[index] === '.') dotCount += 1
        index += 1
      }

      if (dotCount > 1 || normalized.slice(start, index) === '.') {
        throw new Error('数字格式不正确')
      }

      if (normalized[index] === 'e' || normalized[index] === 'E') {
        const exponentStart = index
        index += 1
        if (normalized[index] === '+' || normalized[index] === '-') index += 1
        const exponentDigitsStart = index
        while (index < normalized.length && isDigit(normalized[index])) index += 1
        if (exponentDigitsStart === index) {
          throw new Error(`指数格式不正确：${normalized.slice(start, exponentStart + 1)}`)
        }
      }

      const value = Number(normalized.slice(start, index))
      if (!Number.isFinite(value)) throw new Error('数字超出可计算范围')
      tokens.push({ type: 'number', value })
      continue
    }

    if (char === 'π') {
      tokens.push({ type: 'constant', value: Math.PI })
      index += 1
      continue
    }

    if (isLetter(char)) {
      const start = index
      while (index < normalized.length && isLetter(normalized[index])) index += 1
      const name = normalized.slice(start, index).toLowerCase()

      if (name === 'e') {
        tokens.push({ type: 'constant', value: Math.E })
        continue
      }

      if (name === 'pi') {
        tokens.push({ type: 'constant', value: Math.PI })
        continue
      }

      if ((CALCULATOR_FUNCTIONS as readonly string[]).includes(name)) {
        tokens.push({ type: 'function', value: name as CalculatorFunction })
        continue
      }

      throw new Error(`无法识别的函数：${name}`)
    }

    if (char === '√') {
      tokens.push({ type: 'function', value: 'sqrt' })
      index += 1
      continue
    }

    if (char === '(') {
      tokens.push({ type: 'leftParen' })
      index += 1
      continue
    }

    if (char === ')') {
      tokens.push({ type: 'rightParen' })
      index += 1
      continue
    }

    if (char === '+' || char === '-' || char === '*' || char === '/' || char === '^' || char === '%' || char === '!') {
      tokens.push({ type: 'operator', value: char })
      index += 1
      continue
    }

    throw new Error(`无法识别的字符：${char}`)
  }

  if (tokens.length === 0) return tokens

  // 允许 2(3 + 4)、(1 + 2)π 这样的常见省略乘号写法。
  const withImplicitMultiplication: CalculatorToken[] = []
  tokens.forEach((token, tokenIndex) => {
    const previous = tokens[tokenIndex - 1]
    if (previous && isPrimaryEnd(previous) && isPrimaryStart(token)) {
      withImplicitMultiplication.push({ type: 'operator', value: '*' })
    }
    withImplicitMultiplication.push(token)
  })

  return withImplicitMultiplication
}

class ExpressionParser {
  private index = 0

  constructor(
    private readonly tokens: CalculatorToken[],
    private readonly angleMode: CalculatorAngleMode,
  ) {}

  parse(): number {
    if (this.tokens.length === 0) throw new Error('请输入计算式')
    const value = this.parseAdditive()
    if (this.index < this.tokens.length) throw new Error('括号或运算符位置不正确')
    return this.ensureFinite(value)
  }

  private parseAdditive(): number {
    let value = this.parseMultiplicative()

    while (this.matchOperator('+') || this.matchOperator('-')) {
      const operator = this.previousOperator()
      const right = this.parseMultiplicative()
      if (operator === '+') {
        value += right
      } else if (operator === '-') {
        value -= right
      } else {
        throw new Error('运算符位置不正确')
      }
    }

    return value
  }

  private parseMultiplicative(): number {
    let value = this.parsePower()

    while (this.matchOperator('*') || this.matchOperator('/')) {
      const operator = this.previousOperator()
      const right = this.parsePower()

      if (operator === '*') {
        value *= right
      } else if (operator === '/') {
        if (right === 0) throw new Error('不能除以 0')
        value /= right
      } else {
        throw new Error('运算符位置不正确')
      }
    }

    return value
  }

  private parsePower(): number {
    const value = this.parseUnary()
    if (!this.matchOperator('^')) return value

    return this.ensureFinite(Math.pow(value, this.parsePower()))
  }

  private parseUnary(): number {
    if (this.matchOperator('+')) return this.parseUnary()
    if (this.matchOperator('-')) return -this.parseUnary()

    const functionName = this.matchFunction()
    if (functionName) {
      return this.applyFunction(functionName, this.parseUnary())
    }

    return this.parsePostfix()
  }

  private parsePostfix(): number {
    let value = this.parsePrimary()

    while (this.matchOperator('%') || this.matchOperator('!')) {
      const operator = this.previousOperator()
      if (operator === '%') {
        value /= 100
      } else if (operator === '!') {
        value = this.factorial(value)
      } else {
        throw new Error('运算符位置不正确')
      }
    }

    return value
  }

  private parsePrimary(): number {
    const token = this.tokens[this.index]

    if (!token) throw new Error('计算式不完整')

    if (token.type === 'number' || token.type === 'constant') {
      this.index += 1
      return token.value
    }

    if (token.type === 'leftParen') {
      this.index += 1
      const value = this.parseAdditive()
      if (!this.matchType('rightParen')) throw new Error('括号没有正确闭合')
      return value
    }

    throw new Error('数字、括号或运算符位置不正确')
  }

  private matchOperator(operator: '+' | '-' | '*' | '/' | '^' | '%' | '!'): boolean {
    const token = this.tokens[this.index]
    if (token?.type !== 'operator' || token.value !== operator) return false
    this.index += 1
    return true
  }

  private matchFunction(name?: CalculatorFunction): CalculatorFunction | null {
    const token = this.tokens[this.index]
    if (token?.type !== 'function' || (name && token.value !== name)) return null
    this.index += 1
    return token.value
  }

  private matchType(type: 'rightParen'): boolean {
    if (this.tokens[this.index]?.type !== type) return false
    this.index += 1
    return true
  }

  private previousOperator(): '+' | '-' | '*' | '/' | '^' | '%' | '!' {
    const token = this.tokens[this.index - 1]
    if (token?.type !== 'operator') {
      throw new Error('运算符位置不正确')
    }
    return token.value
  }

  private applyFunction(name: CalculatorFunction, value: number): number {
    switch (name) {
      case 'sqrt':
        if (value < 0) throw new Error('负数不能开平方')
        return this.ensureFinite(Math.sqrt(value))
      case 'sin':
        return this.ensureFinite(Math.sin(this.toRadians(value)))
      case 'cos':
        return this.ensureFinite(Math.cos(this.toRadians(value)))
      case 'tan': {
        const radians = this.toRadians(value)
        if (Math.abs(Math.cos(radians)) < 1e-12) throw new Error('该角度的正切没有定义')
        return this.ensureFinite(Math.tan(radians))
      }
      case 'ln':
        if (value <= 0) throw new Error('ln 的参数必须大于 0')
        return this.ensureFinite(Math.log(value))
      case 'log':
        if (value <= 0) throw new Error('log 的参数必须大于 0')
        return this.ensureFinite(Math.log10(value))
      case 'abs':
        return this.ensureFinite(Math.abs(value))
    }
  }

  private toRadians(value: number): number {
    return this.angleMode === 'deg' ? value * Math.PI / 180 : value
  }

  private factorial(value: number): number {
    if (!Number.isInteger(value) || value < 0) throw new Error('阶乘只支持非负整数')
    if (value > 170) throw new Error('阶乘结果超出可显示范围')

    let result = 1
    for (let factor = 2; factor <= value; factor += 1) result *= factor
    return this.ensureFinite(result)
  }

  private ensureFinite(value: number): number {
    if (!Number.isFinite(value)) throw new Error('计算结果超出可显示范围')
    return value
  }
}

export function evaluateExpression(
  expression: string,
  options: { angleMode?: CalculatorAngleMode } = {},
): number {
  return new ExpressionParser(tokenize(expression), options.angleMode ?? 'deg').parse()
}

export function formatCalculatorNumber(value: number): string {
  if (!Number.isFinite(value)) throw new Error('计算结果超出可显示范围')

  const normalized = Math.abs(value) < 1e-12 ? 0 : value
  return new Intl.NumberFormat('en-US', {
    useGrouping: false,
    maximumFractionDigits: 12,
  }).format(normalized)
}
