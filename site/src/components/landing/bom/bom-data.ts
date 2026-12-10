export type SubsystemId = 'all' | 'psu' | 'mcu' | 'afe' | 'io' | 'mech'

export type LifecycleStatus = 'active' | 'nrnd' | 'eol' | 'obsolete'

export type RiskLevel = 'low' | 'medium' | 'high'

export type BomRevisionId = 'rev-2.4' | 'rev-2.5-rc' | 'rev-2.3'

export type KpiFilterId = 'all' | 'risk' | 'low-stock' | 'unmatched' | 'eol'

export interface TrendPoint {
  month: string
  unitPrice: number
  availability: number
  leadTimeWeeks: number
}

export interface DistributorQuote {
  vendor: 'DigiKey' | 'Mouser' | 'Arrow' | 'LCSC'
  stock: number
  unitPrice: number
  moq: number
  leadTimeWeeks: number
}

export interface AlternatePart {
  id: string
  mpn: string
  manufacturer: string
  description: string
  compatibility: 'Pin-to-Pin' | '功能相容'
  lifecycle: LifecycleStatus
  risk: RiskLevel
  riskScore: number
  stock: number
  unitPrice: number
  leadTimeWeeks: number
  rohs: boolean
  reach: boolean
}

export interface BomPart {
  id: string
  refDes: string
  mpn: string
  manufacturer: string
  subsystem: Exclude<SubsystemId, 'all'>
  category: string
  packageType: string
  valueSpec: string
  description: string
  qty: number
  lifecycle: LifecycleStatus
  risk: RiskLevel
  /** 0–100 risk index (higher = riskier). */
  riskScore: number
  stock: number
  unitPrice: number
  leadTimeWeeks: number
  moq: number
  rohs: boolean
  reach: boolean
  matched: boolean
  locked?: boolean
  note: string
  trend: TrendPoint[]
  quotes: DistributorQuote[]
  alternates: AlternatePart[]
}

export interface SubsystemNode {
  id: Exclude<SubsystemId, 'all'>
  code: string
  name: string
  sheet: string
}

export interface BomRevision {
  id: BomRevisionId
  label: string
  tag: string
  updatedAt: string
  priceMultiplier: number
  description: string
}

export interface ComplianceRuleItem {
  id: string
  code: string
  standard: string
  title: string
  status: 'pass' | 'warning' | 'fail'
  affectedRefDes: string[]
  detail: string
  verified: boolean
}

export const BOM_REVISIONS: ReadonlyArray<BomRevision> = [
  {
    id: 'rev-2.4',
    label: 'Rev 2.4（量產版）',
    tag: 'MP',
    updatedAt: '2026-12-10 14:28',
    priceMultiplier: 1,
    description: '現行量產基準版本，已通過 EMC 與環境可靠度驗證。'
  },
  {
    id: 'rev-2.5-rc',
    label: 'Rev 2.5-RC（降本方案）',
    tag: 'RC',
    updatedAt: '2026-12-10 11:05',
    priceMultiplier: 0.92,
    description: '替換多顆長交期被動元件與二極體，預估單板 BOM 降幅約 8%。'
  },
  {
    id: 'rev-2.3',
    label: 'Rev 2.3（EVT 試產）',
    tag: 'EVT',
    updatedAt: '2026-11-18 17:42',
    priceMultiplier: 1.07,
    description: '早期工程驗證版，保留除錯介面與高裕度電源模組。'
  }
]

export const SUBSYSTEM_NODES: ReadonlyArray<SubsystemNode> = [
  { id: 'psu', code: 'PSU', name: '電源管理', sheet: '01_POWER_RAIL.SCH' },
  { id: 'mcu', code: 'MCU', name: '主控運算', sheet: '02_MCU_CORE.SCH' },
  { id: 'afe', code: 'AFE', name: '類比感測', sheet: '03_SENSING_AFE.SCH' },
  { id: 'io', code: 'I/O', name: '通訊介面', sheet: '04_ISOLATED_IO.SCH' },
  { id: 'mech', code: 'MECH', name: '機構與連接器', sheet: '05_CONN_MECH.SCH' }
]

export const SUBSYSTEM_MAP: Record<Exclude<SubsystemId, 'all'>, SubsystemNode> = {
  psu: SUBSYSTEM_NODES[0],
  mcu: SUBSYSTEM_NODES[1],
  afe: SUBSYSTEM_NODES[2],
  io: SUBSYSTEM_NODES[3],
  mech: SUBSYSTEM_NODES[4]
}

export const LIFECYCLE_LABEL: Record<LifecycleStatus, string> = {
  active: '量產中',
  nrnd: 'NRND',
  eol: '即將停產',
  obsolete: '已停產'
}

export const LIFECYCLE_TONE: Record<LifecycleStatus, 'success' | 'warning' | 'danger' | 'default'> = {
  active: 'success',
  nrnd: 'warning',
  eol: 'danger',
  obsolete: 'danger'
}

export const RISK_LABEL: Record<RiskLevel, string> = {
  low: '低風險',
  medium: '中風險',
  high: '高風險'
}

export const RISK_TONE: Record<RiskLevel, 'success' | 'warning' | 'danger'> = {
  low: 'success',
  medium: 'warning',
  high: 'danger'
}

const MONTHS_12 = [
  '1月', '2月', '3月', '4月', '5月', '6月',
  '7月', '8月', '9月', '10月', '11月', '12月'
]

function buildTrend(
  basePrice: number,
  priceDrift: number[],
  availabilitySeries: number[],
  leadSeries: number[]
): TrendPoint[] {
  return MONTHS_12.map((month, idx) => ({
    month,
    unitPrice: Number((basePrice * (priceDrift[idx] ?? 1)).toFixed(4)),
    availability: availabilitySeries[idx] ?? 4.2,
    leadTimeWeeks: leadSeries[idx] ?? 8
  }))
}

export const INITIAL_BOM_PARTS: BomPart[] = [
  {
    id: 'p-01',
    refDes: 'U1',
    mpn: 'STM32H743VIT6',
    manufacturer: 'STMicroelectronics',
    subsystem: 'mcu',
    category: '微控制器 (MCU)',
    packageType: 'LQFP-100',
    valueSpec: '480MHz / 2MB Flash',
    description: 'ARM Cortex-M7 32-bit 高效能工業微控制器，含雙精度 FPU 與 Ethernet MAC',
    qty: 1,
    lifecycle: 'active',
    risk: 'medium',
    riskScore: 46,
    stock: 4820,
    unitPrice: 8.64,
    leadTimeWeeks: 14,
    moq: 90,
    rohs: true,
    reach: true,
    matched: true,
    locked: true,
    note: '主系統韌體綁定 H7 週邊暫存器，鎖定料號並維持雙通路安全庫存。',
    trend: buildTrend(
      8.64,
      [1.06, 1.05, 1.04, 1.02, 1.01, 1.03, 1.02, 1.0, 0.99, 1.01, 1.0, 1.0],
      [3.4, 3.6, 3.8, 4.0, 4.1, 3.9, 4.0, 4.2, 4.3, 4.1, 4.2, 4.2],
      [18, 17, 16, 16, 15, 15, 14, 14, 14, 15, 14, 14]
    ),
    quotes: [
      { vendor: 'DigiKey', stock: 2140, unitPrice: 8.64, moq: 90, leadTimeWeeks: 14 },
      { vendor: 'Mouser', stock: 1680, unitPrice: 8.79, moq: 90, leadTimeWeeks: 15 },
      { vendor: 'Arrow', stock: 1000, unitPrice: 8.52, moq: 180, leadTimeWeeks: 16 }
    ],
    alternates: [
      {
        id: 'alt-u1-1',
        mpn: 'STM32H753VIT6',
        manufacturer: 'STMicroelectronics',
        description: '同封裝 Cortex-M7 480MHz 含硬體加解密引擎，腳位完全相容',
        compatibility: 'Pin-to-Pin',
        lifecycle: 'active',
        risk: 'low',
        riskScore: 24,
        stock: 9320,
        unitPrice: 8.95,
        leadTimeWeeks: 10,
        rohs: true,
        reach: true
      },
      {
        id: 'alt-u1-2',
        mpn: 'STM32H743VGT6',
        manufacturer: 'STMicroelectronics',
        description: '1MB Flash 版本，適合精簡版韌體降本替代',
        compatibility: 'Pin-to-Pin',
        lifecycle: 'active',
        risk: 'low',
        riskScore: 28,
        stock: 6410,
        unitPrice: 7.82,
        leadTimeWeeks: 11,
        rohs: true,
        reach: true
      }
    ]
  },
  {
    id: 'p-02',
    refDes: 'U2',
    mpn: 'ADS127L11IPWR',
    manufacturer: 'Texas Instruments',
    subsystem: 'afe',
    category: '類比數位轉換器 (ADC)',
    packageType: 'TSSOP-20',
    valueSpec: '24-bit / 400kSPS',
    description: '24-bit 寬頻 Delta-Sigma ADC，超低溫漂與高訊噪比感測前端',
    qty: 2,
    lifecycle: 'active',
    risk: 'high',
    riskScore: 76,
    stock: 340,
    unitPrice: 7.45,
    leadTimeWeeks: 22,
    moq: 250,
    rohs: true,
    reach: true,
    matched: true,
    note: '現貨水位低於兩季安全量，建議預先評估第二來源或提前備料。',
    trend: buildTrend(
      7.45,
      [0.94, 0.95, 0.96, 0.98, 1.0, 1.03, 1.06, 1.08, 1.05, 1.03, 1.01, 1.0],
      [4.5, 4.3, 4.0, 3.7, 3.2, 2.8, 2.5, 2.3, 2.4, 2.6, 2.5, 2.4],
      [12, 13, 14, 16, 18, 20, 22, 24, 23, 22, 22, 22]
    ),
    quotes: [
      { vendor: 'DigiKey', stock: 190, unitPrice: 7.45, moq: 250, leadTimeWeeks: 22 },
      { vendor: 'Mouser', stock: 150, unitPrice: 7.62, moq: 250, leadTimeWeeks: 24 },
      { vendor: 'Arrow', stock: 0, unitPrice: 7.28, moq: 500, leadTimeWeeks: 26 }
    ],
    alternates: [
      {
        id: 'alt-u2-1',
        mpn: 'ADS127L11IRUKR',
        manufacturer: 'Texas Instruments',
        description: 'WQFN-20 封裝版本，供貨穩定但需微調 PCB 焊墊',
        compatibility: '功能相容',
        lifecycle: 'active',
        risk: 'low',
        riskScore: 26,
        stock: 8450,
        unitPrice: 7.12,
        leadTimeWeeks: 10,
        rohs: true,
        reach: true
      },
      {
        id: 'alt-u2-2',
        mpn: 'AD7768-1BRUZ',
        manufacturer: 'Analog Devices',
        description: '24-bit 256kSPS 低雜訊 Sigma-Delta ADC，效能近似',
        compatibility: '功能相容',
        lifecycle: 'active',
        risk: 'medium',
        riskScore: 42,
        stock: 3120,
        unitPrice: 8.15,
        leadTimeWeeks: 14,
        rohs: true,
        reach: true
      }
    ]
  },
  {
    id: 'p-03',
    refDes: 'U3',
    mpn: 'LM5164DDAR',
    manufacturer: 'Texas Instruments',
    subsystem: 'psu',
    category: '降壓穩壓器 (DC-DC)',
    packageType: 'SO-PowerPAD-8',
    valueSpec: '100V / 1A Buck',
    description: '高耐壓同步降壓轉換器，支援 6V–100V 工業電源輸入',
    qty: 1,
    lifecycle: 'active',
    risk: 'low',
    riskScore: 18,
    stock: 28400,
    unitPrice: 2.18,
    leadTimeWeeks: 8,
    moq: 250,
    rohs: true,
    reach: true,
    matched: true,
    note: '主力電源 IC，通路現貨充裕。',
    trend: buildTrend(
      2.18,
      [1.04, 1.03, 1.03, 1.02, 1.01, 1.01, 1.0, 1.0, 0.99, 0.99, 1.0, 1.0],
      [4.6, 4.6, 4.7, 4.8, 4.8, 4.9, 4.9, 4.8, 4.9, 4.9, 4.9, 5.0],
      [10, 10, 9, 9, 8, 8, 8, 8, 8, 8, 8, 8]
    ),
    quotes: [
      { vendor: 'DigiKey', stock: 12400, unitPrice: 2.18, moq: 250, leadTimeWeeks: 8 },
      { vendor: 'Mouser', stock: 9800, unitPrice: 2.24, moq: 250, leadTimeWeeks: 8 },
      { vendor: 'LCSC', stock: 6200, unitPrice: 2.09, moq: 100, leadTimeWeeks: 6 }
    ],
    alternates: [
      {
        id: 'alt-u3-1',
        mpn: 'LM5163DDAR',
        manufacturer: 'Texas Instruments',
        description: '100V / 0.5A 同腳位降壓晶片，輕載應用可省 14% 成本',
        compatibility: 'Pin-to-Pin',
        lifecycle: 'active',
        risk: 'low',
        riskScore: 15,
        stock: 34200,
        unitPrice: 1.88,
        leadTimeWeeks: 7,
        rohs: true,
        reach: true
      }
    ]
  },
  {
    id: 'p-04',
    refDes: 'U4',
    mpn: 'ISO1042DWVR',
    manufacturer: 'Texas Instruments',
    subsystem: 'io',
    category: '隔離收發器 (CAN FD)',
    packageType: 'SOIC-8 Wide',
    valueSpec: '5kVrms / 5Mbps',
    description: '增強型 5kVrms 隔離 CAN FD 收發器，具備 ±70V 匯流排故障保護',
    qty: 2,
    lifecycle: 'active',
    risk: 'low',
    riskScore: 22,
    stock: 19600,
    unitPrice: 2.86,
    leadTimeWeeks: 9,
    moq: 100,
    rohs: true,
    reach: true,
    matched: true,
    note: '工業匯流排必備隔離元件，已通過 UL1577 認證。',
    trend: buildTrend(
      2.86,
      [1.02, 1.02, 1.01, 1.01, 1.0, 1.0, 1.0, 0.99, 0.99, 1.0, 1.0, 1.0],
      [4.5, 4.6, 4.6, 4.7, 4.7, 4.8, 4.8, 4.8, 4.7, 4.8, 4.8, 4.8],
      [11, 11, 10, 10, 10, 9, 9, 9, 9, 9, 9, 9]
    ),
    quotes: [
      { vendor: 'DigiKey', stock: 9200, unitPrice: 2.86, moq: 100, leadTimeWeeks: 9 },
      { vendor: 'Mouser', stock: 6800, unitPrice: 2.91, moq: 100, leadTimeWeeks: 9 },
      { vendor: 'Arrow', stock: 3600, unitPrice: 2.79, moq: 250, leadTimeWeeks: 10 }
    ],
    alternates: [
      {
        id: 'alt-u4-1',
        mpn: 'ADM3055EBRIZ',
        manufacturer: 'Analog Devices',
        description: '整合隔離電源 5kV CAN FD 收發器，供貨穩定',
        compatibility: '功能相容',
        lifecycle: 'active',
        risk: 'low',
        riskScore: 25,
        stock: 7400,
        unitPrice: 3.45,
        leadTimeWeeks: 10,
        rohs: true,
        reach: true
      }
    ]
  },
  {
    id: 'p-05',
    refDes: 'U5',
    mpn: 'MAX3485EESA+',
    manufacturer: 'Analog Devices',
    subsystem: 'io',
    category: '介面收發器 (RS-485)',
    packageType: 'SOIC-8',
    valueSpec: '3.3V / 12Mbps',
    description: '3.3V 低功耗半雙工 RS-485/RS-422 收發器，內建 ±15kV ESD 防護',
    qty: 1,
    lifecycle: 'eol',
    risk: 'high',
    riskScore: 88,
    stock: 210,
    unitPrice: 3.42,
    leadTimeWeeks: 28,
    moq: 100,
    rohs: true,
    reach: false,
    matched: true,
    note: '原廠已發出 PCN 停產通知 (Last Time Buy: 2027 Q1)，須盡速切換至 THVD1450DR。',
    trend: buildTrend(
      3.42,
      [0.86, 0.88, 0.9, 0.93, 0.95, 0.98, 1.0, 1.04, 1.06, 1.04, 1.02, 1.0],
      [4.0, 3.8, 3.4, 3.0, 2.7, 2.3, 1.9, 1.6, 1.5, 1.4, 1.3, 1.2],
      [14, 15, 16, 18, 20, 22, 24, 26, 28, 28, 28, 28]
    ),
    quotes: [
      { vendor: 'DigiKey', stock: 120, unitPrice: 3.42, moq: 100, leadTimeWeeks: 28 },
      { vendor: 'Mouser', stock: 90, unitPrice: 3.68, moq: 100, leadTimeWeeks: 30 }
    ],
    alternates: [
      {
        id: 'alt-u5-1',
        mpn: 'THVD1450DR',
        manufacturer: 'Texas Instruments',
        description: '3.3V/5V 50Mbps RS-485 收發器，±18kV ESD，SOIC-8 腳位完全相容',
        compatibility: 'Pin-to-Pin',
        lifecycle: 'active',
        risk: 'low',
        riskScore: 14,
        stock: 46800,
        unitPrice: 1.18,
        leadTimeWeeks: 6,
        rohs: true,
        reach: true
      },
      {
        id: 'alt-u5-2',
        mpn: 'SP3485EN-L/TR',
        manufacturer: 'MaxLinear',
        description: '3.3V 10Mbps 半雙工 RS-485，低成本 Pin-to-Pin 替代方案',
        compatibility: 'Pin-to-Pin',
        lifecycle: 'active',
        risk: 'low',
        riskScore: 21,
        stock: 31500,
        unitPrice: 0.92,
        leadTimeWeeks: 8,
        rohs: true,
        reach: true
      }
    ]
  },
  {
    id: 'p-06',
    refDes: 'U6',
    mpn: 'OPA2388IDR',
    manufacturer: 'Texas Instruments',
    subsystem: 'afe',
    category: '運算放大器 (Op-Amp)',
    packageType: 'SOIC-8',
    valueSpec: 'Zero-Drift 10MHz',
    description: '雙通道零溫漂精密運算放大器，輸入失調電壓僅 5µV',
    qty: 3,
    lifecycle: 'active',
    risk: 'low',
    riskScore: 20,
    stock: 15800,
    unitPrice: 1.94,
    leadTimeWeeks: 8,
    moq: 250,
    rohs: true,
    reach: true,
    matched: true,
    note: '感測橋路訊號調理專用，溫漂指標經實驗室驗證通過。',
    trend: buildTrend(
      1.94,
      [1.01, 1.01, 1.0, 1.0, 1.0, 1.01, 1.01, 1.0, 1.0, 0.99, 1.0, 1.0],
      [4.7, 4.7, 4.8, 4.8, 4.8, 4.7, 4.8, 4.8, 4.9, 4.9, 4.8, 4.8],
      [9, 9, 9, 8, 8, 8, 8, 8, 8, 8, 8, 8]
    ),
    quotes: [
      { vendor: 'DigiKey', stock: 8100, unitPrice: 1.94, moq: 250, leadTimeWeeks: 8 },
      { vendor: 'Mouser', stock: 5400, unitPrice: 1.98, moq: 250, leadTimeWeeks: 8 },
      { vendor: 'LCSC', stock: 2300, unitPrice: 1.89, moq: 100, leadTimeWeeks: 7 }
    ],
    alternates: [
      {
        id: 'alt-u6-1',
        mpn: 'AD8629ARZ',
        manufacturer: 'Analog Devices',
        description: '雙通道自校零精密運放，低雜訊 Pin-to-Pin 替代',
        compatibility: 'Pin-to-Pin',
        lifecycle: 'active',
        risk: 'low',
        riskScore: 23,
        stock: 11200,
        unitPrice: 2.12,
        leadTimeWeeks: 9,
        rohs: true,
        reach: true
      }
    ]
  },
  {
    id: 'p-07',
    refDes: 'U7',
    mpn: 'TPS7A4700RGWR',
    manufacturer: 'Texas Instruments',
    subsystem: 'psu',
    category: '低壓差穩壓器 (LDO)',
    packageType: 'VQFN-20',
    valueSpec: '36V / 1A 超低雜訊',
    description: '4µVRMS 超低雜訊可程式 LDO，專為精密類比感測軌道供電',
    qty: 2,
    lifecycle: 'nrnd',
    risk: 'medium',
    riskScore: 62,
    stock: 1240,
    unitPrice: 3.15,
    leadTimeWeeks: 18,
    moq: 250,
    rohs: true,
    reach: true,
    matched: true,
    note: '原廠標記 NRND，建議於 Rev 2.6 轉移至 TPS7A4701RGWR。',
    trend: buildTrend(
      3.15,
      [0.95, 0.96, 0.97, 0.98, 0.99, 1.0, 1.02, 1.02, 1.01, 1.01, 1.0, 1.0],
      [4.2, 4.0, 3.9, 3.7, 3.5, 3.3, 3.2, 3.1, 3.0, 3.0, 2.9, 2.9],
      [12, 13, 14, 15, 16, 16, 17, 18, 18, 18, 18, 18]
    ),
    quotes: [
      { vendor: 'DigiKey', stock: 740, unitPrice: 3.15, moq: 250, leadTimeWeeks: 18 },
      { vendor: 'Mouser', stock: 500, unitPrice: 3.22, moq: 250, leadTimeWeeks: 19 }
    ],
    alternates: [
      {
        id: 'alt-u7-1',
        mpn: 'TPS7A4701RGWR',
        manufacturer: 'Texas Instruments',
        description: '二代超低雜訊 1A LDO，與 4700 完全相容且供貨穩定',
        compatibility: 'Pin-to-Pin',
        lifecycle: 'active',
        risk: 'low',
        riskScore: 19,
        stock: 18900,
        unitPrice: 3.04,
        leadTimeWeeks: 8,
        rohs: true,
        reach: true
      }
    ]
  },
  {
    id: 'p-08',
    refDes: 'U8',
    mpn: 'W25Q128JVSIQ',
    manufacturer: 'Winbond',
    subsystem: 'mcu',
    category: '快閃記憶體 (NOR Flash)',
    packageType: 'SOIC-8 208mil',
    valueSpec: '128Mb / 133MHz SPI',
    description: '128Mb Quad-SPI NOR Flash，儲存校正係數與雙分區 OTA 韌體映像',
    qty: 1,
    lifecycle: 'active',
    risk: 'low',
    riskScore: 16,
    stock: 84200,
    unitPrice: 0.78,
    leadTimeWeeks: 6,
    moq: 100,
    rohs: true,
    reach: true,
    matched: true,
    note: '標準通用料件，多通路常備庫存。',
    trend: buildTrend(
      0.78,
      [1.06, 1.05, 1.04, 1.02, 1.01, 1.0, 0.99, 0.98, 0.98, 0.99, 1.0, 1.0],
      [4.9, 4.9, 4.9, 5.0, 5.0, 5.0, 5.0, 5.0, 4.9, 4.9, 5.0, 5.0],
      [7, 7, 7, 6, 6, 6, 6, 6, 6, 6, 6, 6]
    ),
    quotes: [
      { vendor: 'DigiKey', stock: 31200, unitPrice: 0.78, moq: 100, leadTimeWeeks: 6 },
      { vendor: 'Mouser', stock: 24500, unitPrice: 0.81, moq: 100, leadTimeWeeks: 6 },
      { vendor: 'LCSC', stock: 28500, unitPrice: 0.71, moq: 50, leadTimeWeeks: 4 }
    ],
    alternates: [
      {
        id: 'alt-u8-1',
        mpn: 'MX25L12833FM2I-10G',
        manufacturer: 'Macronix',
        description: '128Mb QSPI NOR Flash，工業級溫度 -40~85°C',
        compatibility: 'Pin-to-Pin',
        lifecycle: 'active',
        risk: 'low',
        riskScore: 18,
        stock: 52300,
        unitPrice: 0.76,
        leadTimeWeeks: 7,
        rohs: true,
        reach: true
      }
    ]
  },
  {
    id: 'p-09',
    refDes: 'D1–D4',
    mpn: '1PS79SB70,115',
    manufacturer: 'Nexperia',
    subsystem: 'psu',
    category: '蕭特基二極體',
    packageType: 'SOD-523',
    valueSpec: '70V / 70mA',
    description: '超微型封裝通用蕭特基障壁二極體，用於輸入鉗位與防反接保護',
    qty: 4,
    lifecycle: 'active',
    risk: 'low',
    riskScore: 14,
    stock: 142000,
    unitPrice: 0.045,
    leadTimeWeeks: 5,
    moq: 3000,
    rohs: true,
    reach: true,
    matched: true,
    note: '盤裝捲帶供貨穩定，單板使用 4 顆。',
    trend: buildTrend(
      0.045,
      [1.04, 1.03, 1.02, 1.02, 1.01, 1.0, 1.0, 0.99, 0.99, 1.0, 1.0, 1.0],
      [4.8, 4.8, 4.9, 4.9, 4.9, 5.0, 5.0, 5.0, 5.0, 5.0, 5.0, 5.0],
      [6, 6, 6, 5, 5, 5, 5, 5, 5, 5, 5, 5]
    ),
    quotes: [
      { vendor: 'DigiKey', stock: 68000, unitPrice: 0.045, moq: 3000, leadTimeWeeks: 5 },
      { vendor: 'Mouser', stock: 42000, unitPrice: 0.047, moq: 3000, leadTimeWeeks: 5 },
      { vendor: 'LCSC', stock: 32000, unitPrice: 0.041, moq: 1000, leadTimeWeeks: 4 }
    ],
    alternates: [
      {
        id: 'alt-d1-1',
        mpn: 'RB521S30T1G',
        manufacturer: 'onsemi',
        description: '30V 200mA SOD-523 蕭特基二極體，低壓匯流排相容替代',
        compatibility: 'Pin-to-Pin',
        lifecycle: 'active',
        risk: 'low',
        riskScore: 12,
        stock: 215000,
        unitPrice: 0.039,
        leadTimeWeeks: 5,
        rohs: true,
        reach: true
      }
    ]
  },
  {
    id: 'p-10',
    refDes: 'D5, D6',
    mpn: '150060GS75000',
    manufacturer: 'Würth Elektronik',
    subsystem: 'io',
    category: '發光二極體 (LED)',
    packageType: '0603 SMD',
    valueSpec: '綠光 525nm / 20mA',
    description: '高亮度工業狀態指示 SMD LED，供通訊心跳與故障告警顯示',
    qty: 2,
    lifecycle: 'active',
    risk: 'low',
    riskScore: 21,
    stock: 49500,
    unitPrice: 0.13,
    leadTimeWeeks: 7,
    moq: 500,
    rohs: true,
    reach: true,
    matched: true,
    note: '與面板導光柱光學配光一致。',
    trend: buildTrend(
      0.13,
      [1.02, 1.02, 1.01, 1.01, 1.0, 1.0, 1.0, 1.0, 0.99, 0.99, 1.0, 1.0],
      [4.4, 4.5, 4.5, 4.6, 4.6, 4.7, 4.6, 4.6, 4.7, 4.7, 4.6, 4.6],
      [8, 8, 8, 7, 7, 7, 7, 7, 7, 7, 7, 7]
    ),
    quotes: [
      { vendor: 'DigiKey', stock: 26500, unitPrice: 0.13, moq: 500, leadTimeWeeks: 7 },
      { vendor: 'Mouser', stock: 23000, unitPrice: 0.134, moq: 500, leadTimeWeeks: 7 }
    ],
    alternates: [
      {
        id: 'alt-d5-1',
        mpn: 'LTST-C190KGKT',
        manufacturer: 'Lite-On',
        description: '0603 綠光指示 LED，價格優勢顯著且交期短',
        compatibility: 'Pin-to-Pin',
        lifecycle: 'active',
        risk: 'low',
        riskScore: 13,
        stock: 194000,
        unitPrice: 0.072,
        leadTimeWeeks: 5,
        rohs: true,
        reach: true
      }
    ]
  },
  {
    id: 'p-11',
    refDes: 'C1–C14',
    mpn: 'C3216C0G2A104J160AA',
    manufacturer: 'TDK Corporation',
    subsystem: 'afe',
    category: '積層陶瓷電容 (MLCC)',
    packageType: '1206 SMD',
    valueSpec: '0.1µF 100V C0G ±5%',
    description: '高穩定度 C0G/NP0 溫度補償電容，用於抗混疊濾波器與基準退耦',
    qty: 14,
    lifecycle: 'active',
    risk: 'low',
    riskScore: 15,
    stock: 96400,
    unitPrice: 0.268,
    leadTimeWeeks: 6,
    moq: 2000,
    rohs: true,
    reach: true,
    matched: true,
    note: '濾波關鍵料件，不可替換為 X7R 介質。',
    trend: buildTrend(
      0.268,
      [1.03, 1.03, 1.02, 1.01, 1.01, 1.0, 1.0, 0.99, 0.99, 1.0, 1.0, 1.0],
      [4.8, 4.8, 4.9, 4.9, 4.9, 4.9, 5.0, 5.0, 5.0, 5.0, 5.0, 5.0],
      [7, 7, 7, 6, 6, 6, 6, 6, 6, 6, 6, 6]
    ),
    quotes: [
      { vendor: 'DigiKey', stock: 45200, unitPrice: 0.268, moq: 2000, leadTimeWeeks: 6 },
      { vendor: 'Mouser', stock: 31200, unitPrice: 0.274, moq: 2000, leadTimeWeeks: 6 },
      { vendor: 'LCSC', stock: 20000, unitPrice: 0.252, moq: 1000, leadTimeWeeks: 5 }
    ],
    alternates: [
      {
        id: 'alt-c1-1',
        mpn: 'GCM31C5C2A104JA16L',
        manufacturer: 'Murata Electronics',
        description: '車規 AEC-Q200 1206 0.1µF 100V C0G MLCC',
        compatibility: 'Pin-to-Pin',
        lifecycle: 'active',
        risk: 'low',
        riskScore: 14,
        stock: 74000,
        unitPrice: 0.275,
        leadTimeWeeks: 6,
        rohs: true,
        reach: true
      }
    ]
  },
  {
    id: 'p-12',
    refDes: 'C15–C22',
    mpn: 'GRM188R71H104KA93D',
    manufacturer: 'Murata Electronics',
    subsystem: 'mcu',
    category: '積層陶瓷電容 (MLCC)',
    packageType: '0603 SMD',
    valueSpec: '0.1µF 50V X7R ±10%',
    description: '數位電源軌標準旁路退耦陶瓷電容',
    qty: 8,
    lifecycle: 'active',
    risk: 'low',
    riskScore: 10,
    stock: 420000,
    unitPrice: 0.014,
    leadTimeWeeks: 4,
    moq: 4000,
    rohs: true,
    reach: true,
    matched: true,
    note: '全廠共用標準料。',
    trend: buildTrend(
      0.014,
      [1.0, 1.0, 1.0, 1.0, 0.99, 0.99, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0],
      [5.0, 5.0, 5.0, 5.0, 5.0, 5.0, 5.0, 5.0, 5.0, 5.0, 5.0, 5.0],
      [4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4]
    ),
    quotes: [
      { vendor: 'DigiKey', stock: 185000, unitPrice: 0.014, moq: 4000, leadTimeWeeks: 4 },
      { vendor: 'LCSC', stock: 235000, unitPrice: 0.011, moq: 4000, leadTimeWeeks: 3 }
    ],
    alternates: [
      {
        id: 'alt-c15-1',
        mpn: 'CL10B104KB8NNNC',
        manufacturer: 'Samsung Electro-Mechanics',
        description: '0603 0.1µF 50V X7R 通用退耦電容',
        compatibility: 'Pin-to-Pin',
        lifecycle: 'active',
        risk: 'low',
        riskScore: 10,
        stock: 610000,
        unitPrice: 0.01,
        leadTimeWeeks: 4,
        rohs: true,
        reach: true
      }
    ]
  },
  {
    id: 'p-13',
    refDes: 'L1, L2',
    mpn: 'XAL5030-223MEB',
    manufacturer: 'Coilcraft',
    subsystem: 'psu',
    category: '功率電感',
    packageType: '5.3×5.5mm SMD',
    valueSpec: '22µH / 4.2A 遮蔽式',
    description: '低直流阻抗磁遮蔽功率電感，滿足低輻射 EMI 需求',
    qty: 2,
    lifecycle: 'active',
    risk: 'medium',
    riskScore: 54,
    stock: 920,
    unitPrice: 1.62,
    leadTimeWeeks: 16,
    moq: 250,
    rohs: true,
    reach: true,
    matched: true,
    note: 'Coilcraft 原廠交期較長，建議納入 Würth WE-XHMI 作為備援。',
    trend: buildTrend(
      1.62,
      [0.98, 0.99, 1.0, 1.0, 1.02, 1.03, 1.02, 1.01, 1.01, 1.0, 1.0, 1.0],
      [3.9, 3.8, 3.6, 3.5, 3.4, 3.3, 3.4, 3.5, 3.4, 3.3, 3.4, 3.3],
      [12, 13, 14, 15, 16, 16, 16, 16, 16, 16, 16, 16]
    ),
    quotes: [
      { vendor: 'DigiKey', stock: 580, unitPrice: 1.62, moq: 250, leadTimeWeeks: 16 },
      { vendor: 'Mouser', stock: 340, unitPrice: 1.69, moq: 250, leadTimeWeeks: 16 }
    ],
    alternates: [
      {
        id: 'alt-l1-1',
        mpn: '74439346220',
        manufacturer: 'Würth Elektronik',
        description: 'WE-XHMI 22µH 4.5A 複合式功率電感，現貨充足',
        compatibility: '功能相容',
        lifecycle: 'active',
        risk: 'low',
        riskScore: 22,
        stock: 14800,
        unitPrice: 1.48,
        leadTimeWeeks: 8,
        rohs: true,
        reach: true
      }
    ]
  },
  {
    id: 'p-14',
    refDes: 'R1–R12',
    mpn: 'ERA-3AEB103V',
    manufacturer: 'Panasonic',
    subsystem: 'afe',
    category: '精密薄膜電阻',
    packageType: '0603 SMD',
    valueSpec: '10kΩ ±0.1% 25ppm',
    description: '車規級高精度低溫漂薄膜電阻，用於儀表放大器增益網路',
    qty: 12,
    lifecycle: 'active',
    risk: 'low',
    riskScore: 17,
    stock: 128000,
    unitPrice: 0.082,
    leadTimeWeeks: 6,
    moq: 5000,
    rohs: true,
    reach: true,
    matched: true,
    note: '溫漂 ±25ppm/°C 確保寬溫校正精度。',
    trend: buildTrend(
      0.082,
      [1.01, 1.01, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 0.99, 1.0, 1.0],
      [4.8, 4.8, 4.8, 4.9, 4.9, 4.9, 4.9, 4.9, 4.8, 4.9, 4.9, 4.9],
      [6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6]
    ),
    quotes: [
      { vendor: 'DigiKey', stock: 74000, unitPrice: 0.082, moq: 5000, leadTimeWeeks: 6 },
      { vendor: 'Mouser', stock: 54000, unitPrice: 0.085, moq: 5000, leadTimeWeeks: 6 }
    ],
    alternates: [
      {
        id: 'alt-r1-1',
        mpn: 'RT0603BRD0710KL',
        manufacturer: 'YAGEO',
        description: '0603 10kΩ ±0.1% 25ppm 薄膜電阻，高性價比替代',
        compatibility: 'Pin-to-Pin',
        lifecycle: 'active',
        risk: 'low',
        riskScore: 14,
        stock: 280000,
        unitPrice: 0.058,
        leadTimeWeeks: 5,
        rohs: true,
        reach: true
      }
    ]
  },
  {
    id: 'p-15',
    refDes: 'Y1',
    mpn: 'ABM8G-25.000MHZ-4Y-T3',
    manufacturer: 'Abracon',
    subsystem: 'mcu',
    category: '石英震盪晶體',
    packageType: '3.2×2.5mm SMD',
    valueSpec: '25MHz ±10ppm 18pF',
    description: '高精準度 25MHz 主時脈石英晶體，支援 Ethernet PHY 同步時脈',
    qty: 1,
    lifecycle: 'obsolete',
    risk: 'high',
    riskScore: 94,
    stock: 0,
    unitPrice: 0.64,
    leadTimeWeeks: 32,
    moq: 1000,
    rohs: true,
    reach: true,
    matched: true,
    note: '原廠已停產且全球授權通路零庫存！請立即切換至 Epson TSX-3225。',
    trend: buildTrend(
      0.64,
      [0.85, 0.88, 0.91, 0.95, 1.0, 1.05, 1.12, 1.15, 1.1, 1.05, 1.02, 1.0],
      [3.5, 3.0, 2.5, 2.0, 1.6, 1.2, 0.8, 0.5, 0.3, 0.2, 0.1, 0.0],
      [14, 16, 18, 20, 22, 26, 28, 30, 32, 32, 32, 32]
    ),
    quotes: [
      { vendor: 'DigiKey', stock: 0, unitPrice: 0.64, moq: 1000, leadTimeWeeks: 32 },
      { vendor: 'Mouser', stock: 0, unitPrice: 0.68, moq: 1000, leadTimeWeeks: 32 }
    ],
    alternates: [
      {
        id: 'alt-y1-1',
        mpn: 'TSX-3225 25.0000MF18X-AC3',
        manufacturer: 'Epson',
        description: '3.2×2.5mm 25MHz ±10ppm 18pF 工業級晶體，完全相容',
        compatibility: 'Pin-to-Pin',
        lifecycle: 'active',
        risk: 'low',
        riskScore: 15,
        stock: 64500,
        unitPrice: 0.52,
        leadTimeWeeks: 6,
        rohs: true,
        reach: true
      },
      {
        id: 'alt-y1-2',
        mpn: 'NX3225SA-25.000M-STD-CSR-2',
        manufacturer: 'NDK',
        description: '3.2×2.5mm 25MHz 工業用石英晶體，車規級可靠性',
        compatibility: 'Pin-to-Pin',
        lifecycle: 'active',
        risk: 'low',
        riskScore: 19,
        stock: 41200,
        unitPrice: 0.57,
        leadTimeWeeks: 7,
        rohs: true,
        reach: true
      }
    ]
  },
  {
    id: 'p-16',
    refDes: 'J1',
    mpn: 'SSW-110-23-F-D',
    manufacturer: 'Samtec',
    subsystem: 'mech',
    category: '板對板連接器',
    packageType: '20-Pin 2.54mm THT',
    valueSpec: '雙排母座 鍍金 3µ"',
    description: '高可靠度雙排直立式擴充子卡插座，接觸電阻 < 10mΩ',
    qty: 2,
    lifecycle: 'active',
    risk: 'medium',
    riskScore: 44,
    stock: 2850,
    unitPrice: 2.24,
    leadTimeWeeks: 11,
    moq: 50,
    rohs: true,
    reach: true,
    matched: true,
    note: 'Samtec 客製腳長規格，需維持 6 週緩衝期。',
    trend: buildTrend(
      2.24,
      [0.98, 0.98, 0.99, 1.0, 1.0, 1.01, 1.01, 1.02, 1.01, 1.0, 1.0, 1.0],
      [4.2, 4.2, 4.1, 4.0, 4.0, 3.9, 4.0, 4.0, 4.1, 4.1, 4.0, 4.0],
      [10, 10, 10, 11, 11, 12, 12, 11, 11, 11, 11, 11]
    ),
    quotes: [
      { vendor: 'DigiKey', stock: 1650, unitPrice: 2.24, moq: 50, leadTimeWeeks: 11 },
      { vendor: 'Mouser', stock: 1200, unitPrice: 2.29, moq: 50, leadTimeWeeks: 11 }
    ],
    alternates: [
      {
        id: 'alt-j1-1',
        mpn: 'PPTC102LFBN-RC',
        manufacturer: 'Sullins Connector',
        description: '20-Pin 2.54mm 雙排鍍金母座，成本降低約 35%',
        compatibility: 'Pin-to-Pin',
        lifecycle: 'active',
        risk: 'low',
        riskScore: 20,
        stock: 19400,
        unitPrice: 1.46,
        leadTimeWeeks: 7,
        rohs: true,
        reach: true
      }
    ]
  },
  {
    id: 'p-17',
    refDes: 'J2, J3',
    mpn: '1729128',
    manufacturer: 'Phoenix Contact',
    subsystem: 'mech',
    category: '工業端子台',
    packageType: '2-Pos 5.08mm THT',
    valueSpec: '300V / 15A 螺絲鎖固',
    description: '高耐壓電源與現場匯流排接線端子台，支援 14–26 AWG 線徑',
    qty: 2,
    lifecycle: 'active',
    risk: 'low',
    riskScore: 19,
    stock: 18400,
    unitPrice: 1.12,
    leadTimeWeeks: 7,
    moq: 50,
    rohs: true,
    reach: true,
    matched: true,
    note: '外殼開孔對應 5.08mm 間距。',
    trend: buildTrend(
      1.12,
      [1.0, 1.0, 1.0, 1.01, 1.01, 1.01, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0],
      [4.6, 4.7, 4.7, 4.7, 4.8, 4.8, 4.7, 4.7, 4.8, 4.8, 4.8, 4.8],
      [8, 8, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7]
    ),
    quotes: [
      { vendor: 'DigiKey', stock: 11200, unitPrice: 1.12, moq: 50, leadTimeWeeks: 7 },
      { vendor: 'Mouser', stock: 7200, unitPrice: 1.16, moq: 50, leadTimeWeeks: 7 }
    ],
    alternates: [
      {
        id: 'alt-j2-1',
        mpn: 'OSTTC022162',
        manufacturer: 'On Shore Technology',
        description: '5.08mm 2-Pos 工業接線端子，Pin-to-Pin 經濟替代',
        compatibility: 'Pin-to-Pin',
        lifecycle: 'active',
        risk: 'low',
        riskScore: 17,
        stock: 36000,
        unitPrice: 0.68,
        leadTimeWeeks: 6,
        rohs: true,
        reach: true
      }
    ]
  },
  {
    id: 'p-18',
    refDes: 'HS1',
    mpn: 'CUST-HS-480-AL',
    manufacturer: '待配對（客製加工件）',
    subsystem: 'mech',
    category: '散熱機構件',
    packageType: 'CNC 鋁擠型 42×28mm',
    valueSpec: '陽極黑化 / 附導熱墊',
    description: '電源模組專用客製化鋁擠散熱片，尚未綁定 ERP 核准供應商料號',
    qty: 1,
    lifecycle: 'nrnd',
    risk: 'medium',
    riskScore: 58,
    stock: 480,
    unitPrice: 1.85,
    leadTimeWeeks: 12,
    moq: 200,
    rohs: true,
    reach: false,
    matched: false,
    note: '尚未完成 ERP 供應商料號配對與 REACH 材質聲明上傳。',
    trend: buildTrend(
      1.85,
      [1.0, 1.0, 1.02, 1.02, 1.03, 1.03, 1.02, 1.01, 1.0, 1.0, 1.0, 1.0],
      [3.5, 3.5, 3.4, 3.4, 3.3, 3.3, 3.4, 3.4, 3.5, 3.5, 3.4, 3.4],
      [12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12]
    ),
    quotes: [
      { vendor: 'Arrow', stock: 480, unitPrice: 1.85, moq: 200, leadTimeWeeks: 12 }
    ],
    alternates: [
      {
        id: 'alt-hs1-1',
        mpn: 'ATS-EXL38-300-R0',
        manufacturer: 'Advanced Thermal Solutions',
        description: '標準擠型散熱片（陽極黑），含完整 RoHS/REACH 認證',
        compatibility: '功能相容',
        lifecycle: 'active',
        risk: 'low',
        riskScore: 20,
        stock: 5200,
        unitPrice: 2.05,
        leadTimeWeeks: 7,
        rohs: true,
        reach: true
      }
    ]
  }
]

export const INITIAL_COMPLIANCE_RULES: ComplianceRuleItem[] = [
  {
    id: 'cmp-1',
    code: 'ROHS-3',
    standard: 'EU RoHS 2015/863',
    title: '有害物質限用指令合規性檢查',
    status: 'pass',
    affectedRefDes: [],
    detail: '全部 18 項料件皆已提供原廠 RoHS-3 無鉛聲明書。',
    verified: true
  },
  {
    id: 'cmp-2',
    code: 'REACH-SVHC',
    standard: 'EU REACH (241 SVHC)',
    title: '高度關切物質 (SVHC) 宣告完整度',
    status: 'warning',
    affectedRefDes: ['U5', 'HS1'],
    detail: '有 2 項料件缺少最新版 REACH SVHC 聲明（含待替換 EOL 料件與客製散熱片）。',
    verified: false
  },
  {
    id: 'cmp-3',
    code: 'LC-GATE',
    standard: '內部量產門檻規範',
    title: '禁含已停產 (Obsolete) 或零庫存關鍵 IC',
    status: 'fail',
    affectedRefDes: ['Y1', 'U5'],
    detail: 'Y1 (25MHz 晶體) 已停產且零庫存；U5 (RS-485) 已進入 EOL，需於量產凍結前完成替換。',
    verified: false
  },
  {
    id: 'cmp-4',
    code: 'CMRT-6.4',
    standard: 'RMI CMRT 6.4',
    title: '衝突礦產 (3TG) 供應鏈溯源報告',
    status: 'pass',
    affectedRefDes: [],
    detail: '所有授權半導體原廠皆已於系統匯入年度 CMRT 6.4 稽核報告。',
    verified: true
  }
]

/** Volume tier discount factor based on batch build quantity. */
export function getVolumeDiscount(batchQty: number): number {
  if (batchQty >= 5000) return 0.78
  if (batchQty >= 1000) return 0.86
  if (batchQty >= 500) return 0.92
  return 1
}

export function formatUsd(value: number, precision = 2): string {
  return `$${value.toFixed(precision)}`
}
