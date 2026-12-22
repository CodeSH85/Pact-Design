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
      toast.warning('缺少必填欄位', '請輸入位號與料號。')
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
      manufacturer: manufacturer.trim() || '未指定',
      subsystem,
      category: '自訂料件',
      packageType: 'SMD',
      valueSpec: valueSpec.trim() || '—',
      description: valueSpec.trim() || '手動新增的料件',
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
      note: '',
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
    toast.success('已新增料件', `${trimmedRef} · ${trimmedMpn}`)
  }

  return (
    <ModalContent open={isOpen} onOpenChange={onOpenChange} size="md">
      <ModalDialog>
        <ModalHeader
          title="新增料件"
          description="料件會加入目前版本，成本會重新計算。"
        />
        <ModalBody>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-sm">
            <TextField
              label="位號"
              size="sm"
              value={refDes}
              onValueChange={setRefDes}
              placeholder="U9"
            />
            <TextField
              label="料號"
              size="sm"
              value={mpn}
              onValueChange={setMpn}
              placeholder="INA240A2PWR"
            />
            <TextField
              label="製造商"
              size="sm"
              value={manufacturer}
              onValueChange={setManufacturer}
            />
            <Select
              label="模組"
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
              label="用量"
              size="sm"
              value={qtyStr}
              onValueChange={setQtyStr}
            />
            <TextField
              label="單價 (USD)"
              size="sm"
              value={priceStr}
              onValueChange={setPriceStr}
            />
            <div className="sm:col-span-2">
              <TextField
                label="規格"
                size="sm"
                value={valueSpec}
                onValueChange={setValueSpec}
              />
            </div>
            <Select
              label="生命週期"
              size="sm"
              value={lifecycle}
              onValueChange={(k) => {
                if (k) setLifecycle(k as LifecycleStatus)
              }}
            >
              <SelectItem id="active">量產中</SelectItem>
              <SelectItem id="nrnd">NRND</SelectItem>
              <SelectItem id="eol">即將停產</SelectItem>
              <SelectItem id="obsolete">已停產</SelectItem>
            </Select>
            <div className="flex items-end pb-2xs">
              <Checkbox
                label="符合 RoHS / REACH"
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
            新增
          </Button>
        </ModalFooter>
      </ModalDialog>
    </ModalContent>
  )
}
