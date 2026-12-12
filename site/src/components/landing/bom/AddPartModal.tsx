import { useState } from 'react'
import {
  Button,
  Checkbox,
  ModalBody,
  ModalContent,
  ModalDialog,
  ModalFooter,
  ModalHeader,
  Select,
  SelectItem,
  TextField,
  toast
} from '@pact-design/react'
import {
  SUBSYSTEM_NODES,
  type BomPart,
  type LifecycleStatus,
  type SubsystemId
} from './bom-data'

interface AddPartModalProps {
  isOpen: boolean
  onOpenChange: (open: boolean) => void
  onAddPart: (part: BomPart) => void
}

export function AddPartModal({ isOpen, onOpenChange, onAddPart }: AddPartModalProps) {
  const [refDes, setRefDes] = useState('U9')
  const [mpn, setMpn] = useState('INA240A2PWR')
  const [manufacturer, setManufacturer] = useState('Texas Instruments')
  const [subsystem, setSubsystem] = useState<Exclude<SubsystemId, 'all'>>('afe')
  const [valueSpec, setValueSpec] = useState('電流感測放大器 50V/V')
  const [qtyStr, setQtyStr] = useState('1')
  const [priceStr, setPriceStr] = useState('1.86')
  const [lifecycle, setLifecycle] = useState<LifecycleStatus>('active')
  const [rohs, setRohs] = useState(true)

  const handleSubmit = () => {
    const trimmedMpn = mpn.trim()
    const trimmedRef = refDes.trim()
    if (!trimmedMpn || !trimmedRef) {
      toast.warning('欄位尚未填妥', '請輸入位號 (RefDes) 與製造商料號 (MPN)。')
      return
    }

    const qty = Math.max(1, Number.parseInt(qtyStr, 10) || 1)
    const unitPrice = Math.max(0.01, Number.parseFloat(priceStr) || 0.5)
    const riskScore = lifecycle === 'obsolete' ? 90 : lifecycle === 'eol' ? 82 : lifecycle === 'nrnd' ? 56 : 20
    const risk = riskScore >= 70 ? 'high' : riskScore >= 40 ? 'medium' : 'low'

    const newPart: BomPart = {
      id: `p-custom-${Date.now()}`,
      refDes: trimmedRef,
      mpn: trimmedMpn,
      manufacturer: manufacturer.trim() || '自訂供應商',
      subsystem,
      category: '新增自訂元件',
      packageType: 'SMD',
      valueSpec: valueSpec.trim() || '標準規格',
      description: `${valueSpec.trim() || '自訂新增料件'}（由即時 BOM 工作區手動加入）`,
      qty,
      lifecycle,
      risk,
      riskScore,
      stock: lifecycle === 'obsolete' ? 0 : 8500,
      unitPrice,
      leadTimeWeeks: lifecycle === 'active' ? 8 : 20,
      moq: 100,
      rohs,
      reach: rohs,
      matched: true,
      note: '手動新增之工程評估料件。',
      trend: ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'].map((month, i) => ({
        month,
        unitPrice: Number((unitPrice * (1.03 - i * 0.002)).toFixed(3)),
        availability: lifecycle === 'active' ? 4.6 : 2.1,
        leadTimeWeeks: lifecycle === 'active' ? 8 : 20
      })),
      quotes: [
        { vendor: 'DigiKey', stock: lifecycle === 'obsolete' ? 0 : 5200, unitPrice, moq: 100, leadTimeWeeks: 8 },
        { vendor: 'Mouser', stock: lifecycle === 'obsolete' ? 0 : 3300, unitPrice: Number((unitPrice * 1.03).toFixed(3)), moq: 100, leadTimeWeeks: 9 }
      ],
      alternates: []
    }

    onAddPart(newPart)
    onOpenChange(false)
    toast.success('已新增 BOM 料件', `${trimmedRef} · ${trimmedMpn} 已加入清單並更新成本。`)
  }

  return (
    <ModalContent open={isOpen} onOpenChange={onOpenChange} size="md">
      <ModalDialog>
        <ModalHeader
          title="新增 BOM 料件"
          description="新增自訂元件至現行版本清單，系統將即時重新計算單板成本與風險指標。"
        />
        <ModalBody>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-sm">
            <TextField
              label="位號 (RefDes)"
              size="sm"
              value={refDes}
              onValueChange={setRefDes}
              placeholder="例如 U9, R24"
            />
            <TextField
              label="製造商料號 (MPN)"
              size="sm"
              value={mpn}
              onValueChange={setMpn}
              placeholder="例如 INA240A2PWR"
            />
            <TextField
              label="製造商"
              size="sm"
              value={manufacturer}
              onValueChange={setManufacturer}
            />
            <Select
              label="所屬子系統"
              size="sm"
              value={subsystem}
              onValueChange={(k) => {
                if (k) setSubsystem(k as Exclude<SubsystemId, 'all'>)
              }}
            >
              {SUBSYSTEM_NODES.map((node) => (
                <SelectItem key={node.id} id={node.id}>
                  {node.code} · {node.name}
                </SelectItem>
              ))}
            </Select>
            <TextField
              label="單板用量 (Qty)"
              size="sm"
              value={qtyStr}
              onValueChange={setQtyStr}
            />
            <TextField
              label="預估單價 (USD)"
              size="sm"
              value={priceStr}
              onValueChange={setPriceStr}
            />
            <div className="sm:col-span-2">
              <TextField
                label="規格摘要"
                size="sm"
                value={valueSpec}
                onValueChange={setValueSpec}
              />
            </div>
            <Select
              label="生命週期狀態"
              size="sm"
              value={lifecycle}
              onValueChange={(k) => {
                if (k) setLifecycle(k as LifecycleStatus)
              }}
            >
              <SelectItem id="active">量產中 (Active)</SelectItem>
              <SelectItem id="nrnd">不建議新設計 (NRND)</SelectItem>
              <SelectItem id="eol">即將停產 (EOL)</SelectItem>
              <SelectItem id="obsolete">已停產 (Obsolete)</SelectItem>
            </Select>
            <div className="flex items-end pb-2xs">
              <Checkbox
                label="符合 EU RoHS-3 / REACH"
                checked={rohs}
                onCheckedChange={setRohs}
              />
            </div>
          </div>
        </ModalBody>
        <ModalFooter>
          <Button variant="subtle" color="neutral" size="sm" onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button variant="solid" color="primary" size="sm" onClick={handleSubmit}>
            加入 BOM 清單
          </Button>
        </ModalFooter>
      </ModalDialog>
    </ModalContent>
  )
}
