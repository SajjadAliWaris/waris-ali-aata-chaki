"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  Settings,
  Search,
  AlertTriangle,
  Calculator,
  Users,
  Edit,
  Trash2,
  FileText,
  Calendar,
  Plus,
  CheckCircle,
} from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"

interface Customer {
  id: string
  name: string
  phone?: string
  address?: string
  totalWeight: number
  totalDeduction: number
  totalFlour: number
  totalAmount: number
  pendingAmount: number
  transactions: Transaction[]
}

interface Transaction {
  id: string
  date: string
  weight: number
  cleaning: boolean
  cleaningPaid: boolean
  noDeduction: boolean
  deduction: number
  flourReceived: number
  grindingFee: number
  cleaningFee: number
  flourPayment: number
  totalAmount: number
  paid: boolean
  completed: boolean
  advanceFlour: number
}

interface ChakiSettings {
  baseDeduction: number // per 40kg
  cleaningDeduction: number // additional per 40kg
  grindingFee: number // per 40kg
  flourRate: number // per kg for cleaning/flour payment
}

interface DailyReport {
  date: string
  totalCustomers: number
  totalWeight: number
  totalFlour: number
  totalAmount: number
  paidAmount: number
  pendingAmount: number
  transactions: Transaction[]
  customerDetails: { name: string; weight: number; amount: number; grindingAmount: number }[]
}

interface ManualUdhar {
  id: string
  customerName: string
  amount: number
  description: string
  date: string
  paid: boolean
}

export default function Component() {
  const [isClient, setIsClient] = useState(false)
  const defaultSettings: ChakiSettings = {
    baseDeduction: 2,
    cleaningDeduction: 1,
    grindingFee: 80,
    flourRate: 75,
  }

  const [customers, setCustomers] = useState<Customer[]>([])
  const [manualUdhars, setManualUdhars] = useState<ManualUdhar[]>([])
  const [settings, setSettings] = useState<ChakiSettings>(defaultSettings)

  const [customerName, setCustomerName] = useState("")
  const [weight, setWeight] = useState("")
  const [cleaning, setCleaning] = useState(false)
  const [cleaningPaid, setCleaningPaid] = useState(false)
  const [noDeduction, setNoDeduction] = useState(false)
  const [searchTerm, setSearchTerm] = useState("")
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null)
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null)
  const [editForm, setEditForm] = useState({ name: "", phone: "", address: "" })
  const [editTransactionForm, setEditTransactionForm] = useState({
    weight: 0,
    cleaning: false,
    cleaningPaid: false,
    noDeduction: false,
    paid: false,
    completed: false,
    advanceFlour: 0,
  })

  const [language, setLanguage] = useState<"urdu" | "english">("urdu")
  const [selectedDate, setSelectedDate] = useState("")

  // Manual Udhar form states
  const [showAddUdhar, setShowAddUdhar] = useState(false)
  const [udharForm, setUdharForm] = useState({
    customerName: "",
    amount: "",
    description: "",
  })

  const [advanceFlour, setAdvanceFlour] = useState("")

  // Set isClient to true once the component mounts
  useEffect(() => {
    setIsClient(true)
    setSelectedDate(new Date().toISOString().split('T')[0])
  }, [])

  // Load data from localStorage on component mount
  useEffect(() => {
    if (!isClient) return

    const savedCustomers = localStorage.getItem("aata-chaki-customers")
    const savedSettings = localStorage.getItem("aata-chaki-settings")
    const savedUdhars = localStorage.getItem("aata-chaki-udhars")

    if (savedCustomers) {
      setCustomers(JSON.parse(savedCustomers))
    }
    if (savedSettings) {
      setSettings(JSON.parse(savedSettings))
    }
    if (savedUdhars) {
      setManualUdhars(JSON.parse(savedUdhars))
    }
  }, [])

  // Save data to localStorage whenever customers or settings change
  useEffect(() => {
    localStorage.setItem("aata-chaki-customers", JSON.stringify(customers))
  }, [customers])

  useEffect(() => {
    localStorage.setItem("aata-chaki-settings", JSON.stringify(settings))
  }, [settings])

  useEffect(() => {
    localStorage.setItem("aata-chaki-udhars", JSON.stringify(manualUdhars))
  }, [manualUdhars])

  const calculateTransaction = (
    weight: number,
    cleaning: boolean,
    cleaningPaid: boolean,
    noDeduction: boolean,
    advanceFlour = 0,
  ) => {
    const weightRatio = weight / 40

    let deduction = 0
    let flourReceived = weight
    const grindingFee = settings.grindingFee * weightRatio
    let cleaningFee = 0
    let flourPayment = 0

    if (noDeduction) {
      // Customer pays for flour instead of deduction
      const flourToPayFor = settings.baseDeduction * weightRatio
      flourPayment = flourToPayFor * settings.flourRate
      deduction = 0
      flourReceived = weight

      if (cleaning && cleaningPaid) {
        cleaningFee = settings.cleaningDeduction * weightRatio * settings.flourRate
      }
    } else {
      // Normal deduction logic
      const baseDeduction = settings.baseDeduction * weightRatio

      if (cleaning && cleaningPaid) {
        // If cleaning is paid, no additional deduction
        deduction = baseDeduction
        cleaningFee = settings.cleaningDeduction * weightRatio * settings.flourRate
      } else if (cleaning && !cleaningPaid) {
        // If cleaning not paid, additional deduction
        deduction = baseDeduction + settings.cleaningDeduction * weightRatio
      } else {
        // No cleaning
        deduction = baseDeduction
      }

      flourReceived = weight - deduction
    }

    // Subtract advance flour from final flour received
    const finalFlourReceived = flourReceived - advanceFlour

    const totalAmount = grindingFee + cleaningFee + flourPayment

    return {
      deduction,
      flourReceived: finalFlourReceived,
      originalFlourReceived: flourReceived, // Keep original for display
      grindingFee,
      cleaningFee,
      flourPayment,
      totalAmount,
      advanceFlour,
    }
  }

  const handleSubmit = () => {
    if (!customerName || !weight) return

    const weightNum = Number.parseFloat(weight)
    const advanceFlourNum = Number.parseFloat(advanceFlour) || 0
    const calculation = calculateTransaction(weightNum, cleaning, cleaningPaid, noDeduction, advanceFlourNum)

    const transaction: Transaction = {
      id: Math.random().toString(36).substring(2, 15),
      date: new Date().toISOString().split('T')[0],
      weight: weightNum,
      cleaning,
      cleaningPaid,
      noDeduction,
      deduction: calculation.deduction,
      flourReceived: calculation.flourReceived,
      grindingFee: calculation.grindingFee,
      cleaningFee: calculation.cleaningFee,
      flourPayment: calculation.flourPayment,
      totalAmount: calculation.totalAmount,
      paid: true,
      completed: false,
      advanceFlour: advanceFlourNum,
    }

    const existingCustomer = customers.find((c) => c.name.toLowerCase() === customerName.toLowerCase())

    if (existingCustomer) {
      const updatedCustomer = {
        ...existingCustomer,
        totalWeight: existingCustomer.totalWeight + weightNum,
        totalDeduction: existingCustomer.totalDeduction + calculation.deduction,
        totalFlour: existingCustomer.totalFlour + calculation.flourReceived,
        totalAmount: existingCustomer.totalAmount + calculation.totalAmount,
        transactions: [...existingCustomer.transactions, transaction],
      }

      setCustomers(customers.map((c) => (c.id === existingCustomer.id ? updatedCustomer : c)))
    } else {
      const newCustomer: Customer = {
        id: Math.random().toString(36).substring(2, 15),
        name: customerName,
        totalWeight: weightNum,
        totalDeduction: calculation.deduction,
        totalFlour: calculation.flourReceived,
        totalAmount: calculation.totalAmount,
        pendingAmount: 0,
        transactions: [transaction],
      }

      setCustomers([...customers, newCustomer])
    }

    // Reset form - add advanceFlour reset
    setCustomerName("")
    setWeight("")
    setCleaning(false)
    setCleaningPaid(false)
    setNoDeduction(false)
    setAdvanceFlour("")
  }

  const filteredCustomers = customers.filter((customer) =>
    customer.name.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  const pendingCustomers = customers.filter((customer) => customer.pendingAmount > 0)
  const unpaidUdhars = manualUdhars.filter((udhar) => !udhar.paid)

  const handleEditCustomer = (customer: Customer) => {
    setEditingCustomer(customer)
    setEditForm({
      name: customer.name,
      phone: customer.phone || "",
      address: customer.address || "",
    })
  }

  const handleEditTransaction = (customer: Customer, transaction: Transaction) => {
    setEditingCustomer(customer)
    setEditingTransaction(transaction)
    setEditTransactionForm({
      weight: transaction.weight,
      cleaning: transaction.cleaning,
      cleaningPaid: transaction.cleaningPaid,
      noDeduction: transaction.noDeduction,
      paid: transaction.paid,
      completed: transaction.completed,
      advanceFlour: transaction.advanceFlour || 0,
    })
  }

  const saveCustomerEdit = () => {
    if (!editingCustomer) return

    const updatedCustomer = {
      ...editingCustomer,
      name: editForm.name,
      phone: editForm.phone,
      address: editForm.address,
    }

    setCustomers(customers.map((c) => (c.id === editingCustomer.id ? updatedCustomer : c)))
    setEditingCustomer(null)
  }

  const saveTransactionEdit = () => {
    if (!editingCustomer || !editingTransaction) return

    const calculation = calculateTransaction(
      editTransactionForm.weight,
      editTransactionForm.cleaning,
      editTransactionForm.cleaningPaid,
      editTransactionForm.noDeduction,
      editTransactionForm.advanceFlour,
    )

    const updatedTransaction = {
      ...editingTransaction,
      weight: editTransactionForm.weight,
      cleaning: editTransactionForm.cleaning,
      cleaningPaid: editTransactionForm.cleaningPaid,
      noDeduction: editTransactionForm.noDeduction,
      deduction: calculation.deduction,
      flourReceived: calculation.flourReceived,
      grindingFee: calculation.grindingFee,
      cleaningFee: calculation.cleaningFee,
      flourPayment: calculation.flourPayment,
      totalAmount: calculation.totalAmount,
      paid: editTransactionForm.paid,
      completed: editTransactionForm.completed,
      advanceFlour: editTransactionForm.advanceFlour,
    }

    const updatedCustomer = {
      ...editingCustomer,
      transactions: editingCustomer.transactions.map((t) => (t.id === editingTransaction.id ? updatedTransaction : t)),
    }

    // Recalculate customer totals
    updatedCustomer.totalWeight = updatedCustomer.transactions.reduce((sum, t) => sum + t.weight, 0)
    updatedCustomer.totalDeduction = updatedCustomer.transactions.reduce((sum, t) => sum + t.deduction, 0)
    updatedCustomer.totalFlour = updatedCustomer.transactions.reduce((sum, t) => sum + t.flourReceived, 0)
    updatedCustomer.totalAmount = updatedCustomer.transactions.reduce((sum, t) => sum + t.totalAmount, 0)
    updatedCustomer.pendingAmount = updatedCustomer.transactions
      .filter((t) => !t.paid)
      .reduce((sum, t) => sum + t.totalAmount, 0)

    setCustomers(customers.map((c) => (c.id === editingCustomer.id ? updatedCustomer : c)))
    setEditingCustomer(null)
    setEditingTransaction(null)
  }

  const togglePaymentStatus = (customerId: string, transactionId: string) => {
    setCustomers(
      customers.map((customer) => {
        if (customer.id === customerId) {
          const updatedTransactions = customer.transactions.map((transaction) => {
            if (transaction.id === transactionId) {
              const newPaidStatus = !transaction.paid
              return { ...transaction, paid: newPaidStatus }
            }
            return transaction
          })

          const pendingAmount = updatedTransactions.filter((t) => !t.paid).reduce((sum, t) => sum + t.totalAmount, 0)

          return {
            ...customer,
            transactions: updatedTransactions,
            pendingAmount,
          }
        }
        return customer
      }),
    )
  }

  const toggleCompletionStatus = (customerId: string, transactionId: string) => {
    setCustomers(
      customers.map((customer) => {
        if (customer.id === customerId) {
          const updatedTransactions = customer.transactions.map((transaction) => {
            if (transaction.id === transactionId) {
              return { ...transaction, completed: !transaction.completed }
            }
            return transaction
          })

          return {
            ...customer,
            transactions: updatedTransactions,
          }
        }
        return customer
      }),
    )
  }

  const deleteCustomer = (customerId: string) => {
    if (
      confirm(
        language === "urdu"
          ? "کیا آپ واقعی اس کسٹمر کو ڈیلیٹ کرنا چاہتے ہیں؟"
          : "Are you sure you want to delete this customer?",
      )
    ) {
      setCustomers(customers.filter((c) => c.id !== customerId))
    }
  }

  const addManualUdhar = () => {
    if (!udharForm.customerName || !udharForm.amount) return

    const newUdhar: ManualUdhar = {
      id: Date.now().toString(),
      customerName: udharForm.customerName,
      amount: Number.parseFloat(udharForm.amount),
      description: udharForm.description,
      date: new Date().toLocaleDateString("en-GB"),
      paid: false,
    }

    setManualUdhars([...manualUdhars, newUdhar])
    setUdharForm({ customerName: "", amount: "", description: "" })
    setShowAddUdhar(false)
  }

  const toggleUdharPayment = (udharId: string) => {
    setManualUdhars(manualUdhars.map((udhar) => (udhar.id === udharId ? { ...udhar, paid: !udhar.paid } : udhar)))
  }

  const deleteUdhar = (udharId: string) => {
    if (
      confirm(
        language === "urdu"
          ? "کیا آپ واقعی اس ادھار کو ڈیلیٹ کرنا چاہتے ہیں؟"
          : "Are you sure you want to delete this udhar?",
      )
    ) {
      setManualUdhars(manualUdhars.filter((u) => u.id !== udharId))
    }
  }

  // Get customer's pending amounts (both transaction and manual udhar)
  const getCustomerPendingAmounts = (customerName: string) => {
    const customer = customers.find((c) => c.name.toLowerCase() === customerName.toLowerCase())
    const customerUdhars = manualUdhars.filter(
      (u) => u.customerName.toLowerCase() === customerName.toLowerCase() && !u.paid,
    )

    const transactionPending = customer ? customer.pendingAmount : 0
    const manualUdharPending = customerUdhars.reduce((sum, u) => sum + u.amount, 0)

    return {
      transactionPending,
      manualUdharPending,
      totalPending: transactionPending + manualUdharPending,
      udhars: customerUdhars,
    }
  }

  const getDailyReports = () => {
    const reports: { [key: string]: DailyReport } = {}

    customers.forEach((customer) => {
      customer.transactions.forEach((transaction) => {
        if (!reports[transaction.date]) {
          reports[transaction.date] = {
            date: transaction.date,
            totalCustomers: 0,
            totalWeight: 0,
            totalFlour: 0,
            totalAmount: 0,
            paidAmount: 0,
            pendingAmount: 0,
            transactions: [],
            customerDetails: [],
          }
        }

        reports[transaction.date].totalWeight += transaction.weight
        reports[transaction.date].totalFlour += transaction.flourReceived
        reports[transaction.date].totalAmount += transaction.totalAmount

        if (transaction.paid) {
          reports[transaction.date].paidAmount += transaction.totalAmount
        } else {
          reports[transaction.date].pendingAmount += transaction.totalAmount
        }

        reports[transaction.date].transactions.push(transaction)

        // Add customer details with correct grinding amount calculation
        const existingCustomerDetail = reports[transaction.date].customerDetails.find((c) => c.name === customer.name)
        if (existingCustomerDetail) {
          existingCustomerDetail.weight += transaction.weight
          existingCustomerDetail.amount += transaction.totalAmount
          existingCustomerDetail.grindingAmount += transaction.grindingFee
        } else {
          reports[transaction.date].customerDetails.push({
            name: customer.name,
            weight: transaction.weight,
            amount: transaction.totalAmount,
            grindingAmount: transaction.grindingFee,
          })
        }
      })
    })

    // Add manual udhar payments to reports
    manualUdhars.forEach((udhar) => {
      if (udhar.paid) {
        if (!reports[udhar.date]) {
          reports[udhar.date] = {
            date: udhar.date,
            totalCustomers: 0,
            totalWeight: 0,
            totalFlour: 0,
            totalAmount: 0,
            paidAmount: 0,
            pendingAmount: 0,
            transactions: [],
            customerDetails: [],
          }
        }

        reports[udhar.date].paidAmount += udhar.amount
        reports[udhar.date].totalAmount += udhar.amount

        // Add to customer details
        const existingCustomerDetail = reports[udhar.date].customerDetails.find((c) => c.name === udhar.customerName)
        if (existingCustomerDetail) {
          existingCustomerDetail.amount += udhar.amount
        } else {
          reports[udhar.date].customerDetails.push({
            name: udhar.customerName,
            weight: 0,
            amount: udhar.amount,
            grindingAmount: 0,
          })
        }
      }
    })

    // Count unique customers per day
    Object.keys(reports).forEach((date) => {
      const uniqueCustomers = new Set()
      reports[date].transactions.forEach((transaction) => {
        const customer = customers.find((c) => c.transactions.some((t) => t.id === transaction.id))
        if (customer) uniqueCustomers.add(customer.id)
      })

      // Add manual udhar customers
      manualUdhars.forEach((udhar) => {
        if (udhar.date === date && udhar.paid) {
          uniqueCustomers.add(udhar.customerName)
        }
      })

      reports[date].totalCustomers = uniqueCustomers.size
    })

    return Object.values(reports).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  }

  const getMonthlyReports = () => {
    const dailyReports = getDailyReports()
    const monthlyReports: { [key: string]: DailyReport } = {}

    dailyReports.forEach((report) => {
      const monthKey = report.date.substring(3) // Get MM/YYYY part

      if (!monthlyReports[monthKey]) {
        monthlyReports[monthKey] = {
          date: monthKey,
          totalCustomers: 0,
          totalWeight: 0,
          totalFlour: 0,
          totalAmount: 0,
          paidAmount: 0,
          pendingAmount: 0,
          transactions: [],
          customerDetails: [],
        }
      }

      monthlyReports[monthKey].totalWeight += report.totalWeight
      monthlyReports[monthKey].totalFlour += report.totalFlour
      monthlyReports[monthKey].totalAmount += report.totalAmount
      monthlyReports[monthKey].paidAmount += report.paidAmount
      monthlyReports[monthKey].pendingAmount += report.pendingAmount
      monthlyReports[monthKey].transactions.push(...report.transactions)

      // Merge customer details
      report.customerDetails.forEach((customerDetail) => {
        const existing = monthlyReports[monthKey].customerDetails.find((c) => c.name === customerDetail.name)
        if (existing) {
          existing.weight += customerDetail.weight
          existing.amount += customerDetail.amount
          existing.grindingAmount += customerDetail.grindingAmount
        } else {
          monthlyReports[monthKey].customerDetails.push({ ...customerDetail })
        }
      })
    })

    // Count unique customers per month
    Object.keys(monthlyReports).forEach((month) => {
      const uniqueCustomers = new Set()
      monthlyReports[month].transactions.forEach((transaction) => {
        const customer = customers.find((c) => c.transactions.some((t) => t.id === transaction.id))
        if (customer) uniqueCustomers.add(customer.id)
      })
      monthlyReports[month].totalCustomers = uniqueCustomers.size
    })

    return Object.values(monthlyReports).sort(
      (a, b) => new Date("01/" + b.date).getTime() - new Date("01/" + a.date).getTime(),
    )
  }

  // Group transactions by customer and date
  const getGroupedTransactions = (customer: Customer) => {
    const grouped: { [key: string]: Transaction[] } = {}

    customer.transactions.forEach((transaction) => {
      if (!grouped[transaction.date]) {
        grouped[transaction.date] = []
      }
      grouped[transaction.date].push(transaction)
    })

    return grouped
  }

  // Get completed transactions (flour collected)
  const getCompletedTransactions = () => {
    const completed: { customer: Customer; transaction: Transaction }[] = []

    customers.forEach((customer) => {
      customer.transactions.forEach((transaction) => {
        if (transaction.completed) {
          completed.push({ customer, transaction })
        }
      })
    })

    return completed.sort((a, b) => new Date(b.transaction.date).getTime() - new Date(a.transaction.date).getTime())
  }

  return (
    <>
      <style jsx global>{`
  @import url('https://fonts.googleapis.com/css2?family=Noto+Nastaliq+Urdu:wght@400;700&display=swap');
  
  .urdu-text {
    font-family: 'Noto Nastaliq Urdu', 'Jameel Noori Nastaleeq', 'Al Qalam Taj Nastaleeq', serif;
    direction: rtl;
    text-align: right;
    line-height: 2.2;
    font-size: 1.15em;
    letter-spacing: 0.5px;
    word-spacing: 2px;
  }
  
  .urdu-heading {
    font-family: 'Noto Nastaliq Urdu', 'Jameel Noori Nastaleeq', serif;
    font-weight: 700;
    direction: rtl;
    text-align: center;
    line-height: 2.5;
    letter-spacing: 1px;
    word-spacing: 3px;
  }
  
  .mixed-text {
    font-family: 'Noto Nastaliq Urdu', 'Jameel Noori Nastaleeq', Arial, sans-serif;
    line-height: 1.8;
    letter-spacing: 0.3px;
    word-spacing: 1px;
  }
  
  .english-text {
    font-family: 'Inter', 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
    line-height: 1.6;
    letter-spacing: 0.2px;
    word-spacing: 0.5px;
  }
  
  /* Global font improvements */
  body {
    line-height: 1.7;
    letter-spacing: 0.2px;
  }
  
  /* Button text spacing */
  button {
    letter-spacing: 0.3px;
    word-spacing: 1px;
  }
  
  /* Input and label spacing */
  input, label, textarea {
    line-height: 1.6;
    letter-spacing: 0.2px;
  }
  
  /* Table text spacing */
  table {
    line-height: 1.5;
    letter-spacing: 0.1px;
  }
  
  /* Card content spacing */
  .card-content {
    line-height: 1.7;
  }
`}</style>
      <div
        className="min-h-screen bg-gradient-to-br from-amber-50 to-orange-100"
        style={{
          fontFamily:
            '"Noto Nastaliq Urdu", "Jameel Noori Nastaleeq", "Al Qalam Taj Nastaleeq", "Pak Nastaleeq", serif',
        }}
      >
        <div className="container mx-auto p-2 sm:p-4">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-amber-800 mb-2 urdu-heading">وارث علی آٹا چکی</h1>
            <h2 className="text-2xl font-semibold text-amber-700">Waris Ali Aata Chaki</h2>
            <p className="text-amber-600 mt-2 mixed-text">آٹا پسائی کا کاروبار - Flour Mill Business</p>
          </div>

          <Tabs defaultValue="main" className="w-full">
            <TabsList className="grid w-full grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-1">
              <TabsTrigger value="main" className="flex items-center gap-1 text-xs sm:text-sm">
                <Calculator className="w-3 h-3 sm:w-4 sm:h-4" />
                <span className="hidden xs:inline sm:hidden">Main</span>
                <span className="hidden sm:inline">Main - مین</span>
              </TabsTrigger>
              <TabsTrigger value="customers" className="flex items-center gap-1 text-xs sm:text-sm">
                <Users className="w-3 h-3 sm:w-4 sm:h-4" />
                <span className="hidden xs:inline sm:hidden">Customers</span>
                <span className="hidden sm:inline">Customers - کسٹمرز</span>
              </TabsTrigger>
              <TabsTrigger value="pending" className="flex items-center gap-1 text-xs sm:text-sm">
                <AlertTriangle className="w-3 h-3 sm:w-4 sm:h-4" />
                <span className="hidden xs:inline sm:hidden">
                  Udhar ({pendingCustomers.length + unpaidUdhars.length})
                </span>
                <span className="hidden sm:inline">
                  Udhar - ادھار ({pendingCustomers.length + unpaidUdhars.length})
                </span>
              </TabsTrigger>
              <TabsTrigger value="completed" className="flex items-center gap-1 text-xs sm:text-sm">
                <CheckCircle className="w-3 h-3 sm:w-4 sm:h-4" />
                <span className="hidden xs:inline sm:hidden">Completed</span>
                <span className="hidden sm:inline">Completed - مکمل</span>
              </TabsTrigger>
              <TabsTrigger value="reports" className="flex items-center gap-1 text-xs sm:text-sm">
                <FileText className="w-3 h-3 sm:w-4 sm:h-4" />
                <span className="hidden xs:inline sm:hidden">Reports</span>
                <span className="hidden sm:inline">Reports - رپورٹس</span>
              </TabsTrigger>
              <TabsTrigger value="settings" className="flex items-center gap-1 text-xs sm:text-sm">
                <Settings className="w-3 h-3 sm:w-4 sm:h-4" />
                <span className="hidden xs:inline sm:hidden">Settings</span>
                <span className="hidden sm:inline">Settings - سیٹنگز</span>
              </TabsTrigger>
            </TabsList>

            <TabsContent value="main" className="space-y-6">
              <div className="min-h-[80vh] flex items-center justify-center">
                <Card className="w-full max-w-6xl">
                  <CardHeader className="text-center">
                    <CardTitle className="flex items-center justify-center gap-2 text-2xl">
                      <Calculator className="w-6 h-6" />
                      نیا آرڈر - New Order
                    </CardTitle>
                    <CardDescription className="text-lg">
                      Enter customer details and wheat information - کسٹمر کی تفصیلات اور گندم کی معلومات درج کریں
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6 p-8">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-3">
                        <Label htmlFor="customerName" className="text-lg">
                          Customer Name - کسٹمر کا نام
                        </Label>
                        <Input
                          id="customerName"
                          placeholder="Enter customer name - کسٹمر کا نام درج کریں"
                          value={customerName}
                          onChange={(e) => setCustomerName(e.target.value)}
                          className="h-12 text-lg"
                        />

                        {/* Show pending amounts when customer name is entered */}
                        {customerName &&
                          (() => {
                            const pendingData = getCustomerPendingAmounts(customerName)
                            if (pendingData.totalPending > 0) {
                              return (
                                <Alert className="border-red-200 bg-red-50">
                                  <AlertTriangle className="h-4 w-4 text-red-600" />
                                  <AlertDescription className="text-red-800">
                                    <div className="space-y-1">
                                      <p className="font-semibold">
                                        {language === "urdu" ? "اس کسٹمر کا ادھار:" : "Customer Pending Amount:"}
                                        <span className="text-red-600 ml-2">
                                          Rs.{pendingData.totalPending.toFixed(0)}
                                        </span>
                                      </p>
                                      {pendingData.transactionPending > 0 && (
                                        <p className="text-sm">
                                          {language === "urdu" ? "لین دین کا ادھار:" : "Transaction Pending:"} Rs.
                                          {pendingData.transactionPending.toFixed(0)}
                                        </p>
                                      )}
                                      {pendingData.udhars.map((udhar) => (
                                        <p key={udhar.id} className="text-sm">
                                          {udhar.date} - {udhar.description}: Rs.{udhar.amount.toFixed(0)}
                                        </p>
                                      ))}
                                    </div>
                                  </AlertDescription>
                                </Alert>
                              )
                            }
                            return null
                          })()}
                      </div>

                      <div className="space-y-3">
                        <Label htmlFor="weight" className="text-lg">
                          Weight (kg) - وزن (کلو)
                        </Label>
                        <Input
                          id="weight"
                          type="number"
                          placeholder="Enter weight in kg - وزن کلو میں درج کریں"
                          value={weight}
                          onChange={(e) => setWeight(e.target.value)}
                          className="h-12 text-lg"
                        />
                      </div>

                      <div className="space-y-3">
                        <Label htmlFor="advanceFlour" className="text-lg">
                          Advance Flour Taken (kg) - ایڈوانس آٹا لیا گیا (کلو)
                        </Label>
                        <Input
                          id="advanceFlour"
                          type="number"
                          placeholder="Enter advance flour taken - ایڈوانس آٹا درج کریں"
                          value={advanceFlour}
                          onChange={(e) => setAdvanceFlour(e.target.value)}
                          className="h-12 text-lg"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      <div className="flex items-center space-x-3 p-4 border rounded-lg">
                        <Switch id="cleaning" checked={cleaning} onCheckedChange={setCleaning} />
                        <Label htmlFor="cleaning" className="text-base">
                          Wheat Cleaning Required - گندم کی صفائی درکار
                        </Label>
                      </div>

                      {cleaning && (
                        <div className="flex items-center space-x-3 p-4 border rounded-lg">
                          <Switch id="cleaningPaid" checked={cleaningPaid} onCheckedChange={setCleaningPaid} />
                          <Label htmlFor="cleaningPaid" className="text-base">
                            Customer Pays for Cleaning - کسٹمر صفائی کے پیسے دے گا
                          </Label>
                        </div>
                      )}

                      <div className="flex items-center space-x-3 p-4 border rounded-lg">
                        <Switch id="noDeduction" checked={noDeduction} onCheckedChange={setNoDeduction} />
                        <Label htmlFor="noDeduction" className="text-base">
                          No Deduction (Pay for Flour) - کوئی کٹائی نہیں (آٹے کے پیسے)
                        </Label>
                      </div>
                    </div>

                    {weight && (
                      <Card className="bg-muted/50 p-6">
                        <CardHeader>
                          <CardTitle className="text-xl text-center">
                            Calculation Preview - حساب کتاب کا جائزہ
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          {(() => {
                            const calc = calculateTransaction(
                              Number.parseFloat(weight) || 0,
                              cleaning,
                              cleaningPaid,
                              noDeduction,
                              Number.parseFloat(advanceFlour) || 0,
                            )
                            return (
                              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 text-base">
                                <div className="text-center p-4 bg-white rounded-lg">
                                  <p className="font-medium mb-2">Deduction - کٹائی</p>
                                  <p className="text-2xl font-bold text-red-600">{calc.deduction.toFixed(2)} kg</p>
                                </div>
                                <div className="text-center p-4 bg-white rounded-lg">
                                  <p className="font-medium mb-2">Original Flour - اصل آٹا</p>
                                  <p className="text-2xl font-bold text-blue-600">
                                    {calc.originalFlourReceived.toFixed(2)} kg
                                  </p>
                                </div>
                                <div className="text-center p-4 bg-white rounded-lg">
                                  <p className="font-medium mb-2">Advance Taken - ایڈوانس لیا</p>
                                  <p className="text-2xl font-bold text-red-600">{calc.advanceFlour.toFixed(2)} kg</p>
                                </div>
                                <div className="text-center p-4 bg-white rounded-lg">
                                  <p className="font-medium mb-2">Final Flour - حتمی آٹا</p>
                                  <p className="text-2xl font-bold text-green-600">
                                    {calc.flourReceived.toFixed(2)} kg
                                  </p>
                                </div>
                                <div className="text-center p-4 bg-white rounded-lg">
                                  <p className="font-medium mb-2">Grinding Fee - پسائی</p>
                                  <p className="text-2xl font-bold text-blue-600">Rs.{calc.grindingFee.toFixed(0)}</p>
                                </div>
                                <div className="text-center p-4 bg-white rounded-lg">
                                  <p className="font-medium mb-2">Total Amount - کل رقم</p>
                                  <p className="text-2xl font-bold text-purple-600">
                                    Rs.{calc.totalAmount.toFixed(0)}
                                    {calc.cleaningFee > 0 && (
                                      <span className="text-sm font-normal text-muted-foreground block">
                                        (includes cleaning: Rs.{calc.cleaningFee.toFixed(0)})
                                      </span>
                                    )}
                                  </p>
                                </div>
                              </div>
                            )
                          })()}
                        </CardContent>
                      </Card>
                    )}

                    <Button
                      onClick={handleSubmit}
                      className="w-full h-14 text-xl"
                      size="lg"
                      disabled={!customerName || !weight}
                    >
                      Submit Order - آرڈر جمع کریں
                    </Button>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="customers" className="space-y-6">
              <Card>
                <CardHeader>
                  <div className="flex justify-between items-center">
                    <CardTitle className="flex items-center gap-2">
                      <Users className="w-5 h-5" />
                      {language === "urdu" ? "کسٹمر ریکارڈ" : "Customer Records"}
                    </CardTitle>
                    <div className="flex gap-2">
                      <Button
                        variant={language === "urdu" ? "default" : "outline"}
                        onClick={() => setLanguage("urdu")}
                        size="sm"
                      >
                        اردو
                      </Button>
                      <Button
                        variant={language === "english" ? "default" : "outline"}
                        onClick={() => setLanguage("english")}
                        size="sm"
                      >
                        English
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex flex-col sm:flex-row gap-4">
                      <div className="flex items-center gap-2">
                        <Search className="w-4 h-4" />
                        <Input
                          placeholder={language === "urdu" ? "کسٹمر تلاش کریں..." : "Search customers..."}
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                          className="flex-1"
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4" />
                        <Input
                          type="date"
                          value={selectedDate.split("/").reverse().join("-")}
                          onChange={(e) => setSelectedDate(new Date(e.target.value).toLocaleDateString("en-GB"))}
                          className="w-auto"
                        />
                      </div>
                    </div>

                    <div className="space-y-4">
                      {filteredCustomers
                        .filter((customer) =>
                          customer.transactions.some((t) => t.date === selectedDate && !t.completed),
                        )
                        .map((customer) => {
                          const todayTransactions = customer.transactions.filter(
                            (t) => t.date === selectedDate && !t.completed,
                          )
                          return (
                            <Card key={customer.id} className="p-6">
                              <CardHeader>
                                <div className="flex justify-between items-start">
                                  <div>
                                    <CardTitle className="text-2xl mb-2">{customer.name}</CardTitle>
                                    {customer.phone && (
                                      <p className="text-lg text-muted-foreground mb-1">
                                        {language === "urdu" ? "فون:" : "Phone:"} {customer.phone}
                                      </p>
                                    )}
                                    {customer.address && (
                                      <p className="text-lg text-muted-foreground">
                                        {language === "urdu" ? "پتہ:" : "Address:"} {customer.address}
                                      </p>
                                    )}
                                  </div>
                                  <div className="flex gap-2">
                                    <Button variant="outline" size="sm" onClick={() => handleEditCustomer(customer)}>
                                      <Edit className="w-4 h-4" />
                                    </Button>
                                    <Button variant="destructive" size="sm" onClick={() => deleteCustomer(customer.id)}>
                                      <Trash2 className="w-4 h-4" />
                                    </Button>
                                  </div>
                                </div>
                              </CardHeader>
                              <CardContent>
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
                                  <div className="text-center p-4 bg-muted/30 rounded-lg">
                                    <p className="font-medium text-lg mb-2">
                                      {language === "urdu" ? "آج کا وزن" : "Today's Weight"}
                                    </p>
                                    <p className="text-2xl font-bold">
                                      {todayTransactions.reduce((sum, t) => sum + t.weight, 0).toFixed(2)} kg
                                    </p>
                                  </div>
                                  <div className="text-center p-4 bg-muted/30 rounded-lg">
                                    <p className="font-medium text-lg mb-2">
                                      {language === "urdu" ? "آج کا آٹا" : "Today's Flour"}
                                    </p>
                                    <p className="text-2xl font-bold">
                                      {todayTransactions.reduce((sum, t) => sum + t.flourReceived, 0).toFixed(2)} kg
                                    </p>
                                  </div>
                                  <div className="text-center p-4 bg-muted/30 rounded-lg">
                                    <p className="font-medium text-lg mb-2">
                                      {language === "urdu" ? "آج کی رقم" : "Today's Amount"}
                                    </p>
                                    <p className="text-2xl font-bold">
                                      Rs.{todayTransactions.reduce((sum, t) => sum + t.totalAmount, 0).toFixed(0)}
                                    </p>
                                  </div>
                                  <div className="text-center p-4 bg-muted/30 rounded-lg">
                                    <p className="font-medium text-lg mb-2">
                                      {language === "urdu" ? "آج کے لین دین" : "Today's Transactions"}
                                    </p>
                                    <p className="text-2xl font-bold">{todayTransactions.length}</p>
                                  </div>
                                </div>

                                <div className="space-y-4">
                                  <h4 className="font-semibold text-xl">
                                    {language === "urdu" ? `${selectedDate} کی تفصیلات` : `Details for ${selectedDate}`}
                                  </h4>
                                  {todayTransactions.map((transaction) => (
                                    <Card key={transaction.id} className="bg-muted/20 p-4">
                                      <div className="flex justify-between items-center">
                                        <div className="text-base space-y-2">
                                          <p>
                                            <strong>{language === "urdu" ? "وزن:" : "Weight:"}</strong>{" "}
                                            {transaction.weight}kg |
                                            <strong>{language === "urdu" ? " آٹا:" : " Flour:"}</strong>{" "}
                                            {transaction.flourReceived.toFixed(2)}kg
                                          </p>
                                          <p>
                                            <strong>{language === "urdu" ? "رقم:" : "Amount:"}</strong> Rs.
                                            {transaction.totalAmount.toFixed(0)} |
                                            <strong>{language === "urdu" ? " صفائی:" : " Cleaning:"}</strong>{" "}
                                            {transaction.cleaning
                                              ? language === "urdu"
                                                ? "ہاں"
                                                : "Yes"
                                              : language === "urdu"
                                                ? "نہیں"
                                                : "No"}
                                          </p>
                                          {transaction.advanceFlour > 0 && (
                                            <p className="text-red-600 font-semibold">
                                              <strong>{language === "urdu" ? "ایڈوانس آٹا:" : "Advance Flour:"}</strong>{" "}
                                              {transaction.advanceFlour.toFixed(2)}kg
                                            </p>
                                          )}
                                          {transaction.noDeduction && (
                                            <p>
                                              <strong>
                                                {language === "urdu" ? "کوئی کٹائی نہیں" : "No Deduction"}
                                              </strong>
                                            </p>
                                          )}
                                        </div>
                                        <div className="flex items-center gap-3 flex-wrap">
                                          <Badge
                                            variant={transaction.paid ? "secondary" : "destructive"}
                                            className="text-base px-3 py-1"
                                          >
                                            {transaction.paid
                                              ? language === "urdu"
                                                ? "ادا شدہ"
                                                : "Paid"
                                              : language === "urdu"
                                                ? "باقی"
                                                : "Pending"}
                                          </Badge>

                                          <Button
                                            size="sm"
                                            variant="outline"
                                            onClick={() => handleEditTransaction(customer, transaction)}
                                          >
                                            <Edit className="w-3 h-3" />
                                          </Button>
                                          <Button
                                            size="sm"
                                            variant={transaction.paid ? "destructive" : "default"}
                                            onClick={() => togglePaymentStatus(customer.id, transaction.id)}
                                          >
                                            {transaction.paid
                                              ? language === "urdu"
                                                ? "غیر ادا شدہ"
                                                : "Mark Unpaid"
                                              : language === "urdu"
                                                ? "ادا شدہ"
                                                : "Mark Paid"}
                                          </Button>
                                          <Button
                                            size="sm"
                                            variant={transaction.completed ? "outline" : "default"}
                                            onClick={() => toggleCompletionStatus(customer.id, transaction.id)}
                                          >
                                            {transaction.completed
                                              ? language === "urdu"
                                                ? "واپس کریں"
                                                : "Mark Incomplete"
                                              : language === "urdu"
                                                ? "مکمل کریں"
                                                : "Mark Complete"}
                                          </Button>
                                        </div>
                                      </div>
                                    </Card>
                                  ))}
                                </div>
                              </CardContent>
                            </Card>
                          )
                        })}
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Edit Customer Dialog */}
              <Dialog open={editingCustomer !== null} onOpenChange={() => setEditingCustomer(null)}>
                <DialogContent className="mixed-text">
                  <DialogHeader>
                    <DialogTitle className="mixed-text">
                      {language === "urdu" ? "کسٹمر میں تبدیلی" : "Edit Customer"}
                    </DialogTitle>
                    <DialogDescription className="mixed-text">
                      {language === "urdu" ? "کسٹمر کی معلومات اپ ڈیٹ کریں" : "Update customer information"}
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="editName" className="mixed-text">
                        {language === "urdu" ? "نام" : "Name"}
                      </Label>
                      <Input
                        id="editName"
                        value={editForm.name}
                        onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                        className="mixed-text"
                      />
                    </div>
                    <div>
                      <Label htmlFor="editPhone" className="mixed-text">
                        {language === "urdu" ? "فون" : "Phone"}
                      </Label>
                      <Input
                        id="editPhone"
                        value={editForm.phone}
                        onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                        className="mixed-text"
                      />
                    </div>
                    <div>
                      <Label htmlFor="editAddress" className="mixed-text">
                        {language === "urdu" ? "پتہ" : "Address"}
                      </Label>
                      <Textarea
                        id="editAddress"
                        value={editForm.address}
                        onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                        className="mixed-text"
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button onClick={saveCustomerEdit} className="mixed-text">
                      {language === "urdu" ? "تبدیلیاں محفوظ کریں" : "Save Changes"}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>

              {/* Edit Transaction Dialog */}
              <Dialog open={editingTransaction !== null} onOpenChange={() => setEditingTransaction(null)}>
                <DialogContent className="mixed-text">
                  <DialogHeader>
                    <DialogTitle className="mixed-text">
                      {language === "urdu" ? "لین دین میں تبدیلی" : "Edit Transaction"}
                    </DialogTitle>
                    <DialogDescription className="mixed-text">
                      {language === "urdu" ? "لین دین کی تفصیلات اپ ڈیٹ کریں" : "Update transaction details"}
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="editWeight" className="mixed-text">
                        {language === "urdu" ? "وزن (کلو)" : "Weight (kg)"}
                      </Label>
                      <Input
                        id="editWeight"
                        type="number"
                        value={editTransactionForm.weight}
                        onChange={(e) =>
                          setEditTransactionForm({
                            ...editTransactionForm,
                            weight: Number.parseFloat(e.target.value) || 0,
                          })
                        }
                        className="mixed-text"
                      />
                    </div>
                    <div className="flex items-center space-x-2">
                      <Switch
                        id="editCleaning"
                        checked={editTransactionForm.cleaning}
                        onCheckedChange={(checked) =>
                          setEditTransactionForm({ ...editTransactionForm, cleaning: checked })
                        }
                      />
                      <Label htmlFor="editCleaning" className="mixed-text">
                        {language === "urdu" ? "صفائی درکار" : "Cleaning Required"}
                      </Label>
                    </div>
                    {editTransactionForm.cleaning && (
                      <div className="flex items-center space-x-2">
                        <Switch
                          id="editCleaningPaid"
                          checked={editTransactionForm.cleaningPaid}
                          onCheckedChange={(checked) =>
                            setEditTransactionForm({ ...editTransactionForm, cleaningPaid: checked })
                          }
                        />
                        <Label htmlFor="editCleaningPaid" className="mixed-text">
                          {language === "urdu" ? "صفائی کے پیسے" : "Cleaning Paid"}
                        </Label>
                      </div>
                    )}
                    <div className="flex items-center space-x-2">
                      <Switch
                        id="editNoDeduction"
                        checked={editTransactionForm.noDeduction}
                        onCheckedChange={(checked) =>
                          setEditTransactionForm({ ...editTransactionForm, noDeduction: checked })
                        }
                      />
                      <Label htmlFor="editNoDeduction" className="mixed-text">
                        {language === "urdu" ? "کوئی کٹائی نہیں" : "No Deduction"}
                      </Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Switch
                        id="editPaid"
                        checked={editTransactionForm.paid}
                        onCheckedChange={(checked) => setEditTransactionForm({ ...editTransactionForm, paid: checked })}
                      />
                      <Label htmlFor="editPaid" className="mixed-text">
                        {language === "urdu" ? "ادائیگی موصول" : "Payment Received"}
                      </Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Switch
                        id="editCompleted"
                        checked={editTransactionForm.completed}
                        onCheckedChange={(checked) =>
                          setEditTransactionForm({ ...editTransactionForm, completed: checked })
                        }
                      />
                      <Label htmlFor="editCompleted" className="mixed-text">
                        {language === "urdu" ? "آٹا لے گیا" : "Flour Collected"}
                      </Label>
                    </div>
                    <div>
                      <Label htmlFor="editAdvanceFlour" className="mixed-text">
                        {language === "urdu" ? "ایڈوانس آٹا (کلو)" : "Advance Flour (kg)"}
                      </Label>
                      <Input
                        id="editAdvanceFlour"
                        type="number"
                        value={editTransactionForm.advanceFlour}
                        onChange={(e) =>
                          setEditTransactionForm({
                            ...editTransactionForm,
                            advanceFlour: Number.parseFloat(e.target.value) || 0,
                          })
                        }
                        className="mixed-text"
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button onClick={saveTransactionEdit} className="mixed-text">
                      {language === "urdu" ? "تبدیلیاں محفوظ کریں" : "Save Changes"}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </TabsContent>

            <TabsContent value="pending" className="space-y-6">
              <Card>
                <CardHeader>
                  <div className="flex justify-between items-center">
                    <CardTitle className="flex items-center gap-2">
                      <AlertTriangle className="w-5 h-5" />
                      {language === "urdu" ? "باقی ادائیگیاں (ادھار)" : "Pending Payments (Udhar)"}
                    </CardTitle>
                    <Button onClick={() => setShowAddUdhar(true)} className="flex items-center gap-2">
                      <Plus className="w-4 h-4" />
                      {language === "urdu" ? "نیا ادھار" : "Add Udhar"}
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-6">
                    {/* Transaction Pending Payments */}
                    {pendingCustomers.length > 0 && (
                      <div>
                        <h3 className="text-lg font-semibold mb-4">
                          {language === "urdu" ? "لین دین کی باقی ادائیگیاں" : "Transaction Pending Payments"}
                        </h3>
                        {pendingCustomers.map((customer) => (
                          <Card key={customer.id}>
                            <CardContent className="pt-6">
                              <div className="flex justify-between items-center">
                                <div>
                                  <h3 className="font-semibold text-lg">{customer.name}</h3>
                                  <p className="text-sm text-muted-foreground">
                                    {language === "urdu" ? "کل لین دین:" : "Total transactions:"}{" "}
                                    {customer.transactions.length}
                                  </p>
                                </div>
                                <div className="flex items-center gap-3">
                                  <p className="text-2xl font-bold text-red-600">
                                    Rs.{customer.pendingAmount.toFixed(0)}
                                  </p>
                                  <Button
                                    size="sm"
                                    onClick={() => {
                                      // Mark all unpaid transactions as paid for this customer
                                      setCustomers(
                                        customers.map((c) => {
                                          if (c.id === customer.id) {
                                            const updatedTransactions = c.transactions.map((t) => ({
                                              ...t,
                                              paid: true,
                                            }))
                                            return {
                                              ...c,
                                              transactions: updatedTransactions,
                                              pendingAmount: 0,
                                            }
                                          }
                                          return c
                                        }),
                                      )
                                    }}
                                    className="bg-green-600 hover:bg-green-700"
                                  >
                                    {language === "urdu" ? "وصول کریں" : "Collect"}
                                  </Button>
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    )}

                    {/* Manual Udhar */}
                    {unpaidUdhars.length > 0 && (
                      <div>
                        <h3 className="text-lg font-semibold mb-4">
                          {language === "urdu" ? "دستی ادھار" : "Manual Udhar"}
                        </h3>
                        <div className="space-y-4">
                          {unpaidUdhars.map((udhar) => (
                            <Card key={udhar.id}>
                              <CardContent className="pt-6">
                                <div className="flex justify-between items-center">
                                  <div>
                                    <h3 className="font-semibold text-lg">{udhar.customerName}</h3>
                                    <p className="text-sm text-muted-foreground">{udhar.description}</p>
                                    <p className="text-sm text-muted-foreground">
                                      {language === "urdu" ? "تاریخ:" : "Date:"} {udhar.date}
                                    </p>
                                  </div>
                                  <div className="flex items-center gap-3">
                                    <p className="text-2xl font-bold text-red-600">Rs.{udhar.amount.toFixed(0)}</p>
                                    <Button
                                      size="sm"
                                      onClick={() => toggleUdharPayment(udhar.id)}
                                      className="bg-green-600 hover:bg-green-700"
                                    >
                                      {language === "urdu" ? "وصول کریں" : "Collect"}
                                    </Button>
                                    <Button size="sm" variant="destructive" onClick={() => deleteUdhar(udhar.id)}>
                                      <Trash2 className="w-4 h-4" />
                                    </Button>
                                  </div>
                                </div>
                              </CardContent>
                            </Card>
                          ))}
                        </div>
                      </div>
                    )}

                    {pendingCustomers.length === 0 && unpaidUdhars.length === 0 && (
                      <p className="text-center text-muted-foreground py-8">
                        {language === "urdu" ? "کوئی باقی ادائیگی نہیں" : "No pending payments"}
                      </p>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Add Manual Udhar Dialog */}
              <Dialog open={showAddUdhar} onOpenChange={setShowAddUdhar}>
                <DialogContent className="mixed-text">
                  <DialogHeader>
                    <DialogTitle className="mixed-text">
                      {language === "urdu" ? "نیا ادھار شامل کریں" : "Add New Udhar"}
                    </DialogTitle>
                    <DialogDescription className="mixed-text">
                      {language === "urdu" ? "دستی ادھار کی تفصیلات درج کریں" : "Enter manual udhar details"}
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="udharCustomerName" className="mixed-text">
                        {language === "urdu" ? "کسٹمر کا نام" : "Customer Name"}
                      </Label>
                      <Input
                        id="udharCustomerName"
                        value={udharForm.customerName}
                        onChange={(e) => setUdharForm({ ...udharForm, customerName: e.target.value })}
                        placeholder={language === "urdu" ? "کسٹمر کا نام درج کریں" : "Enter customer name"}
                        className="mixed-text"
                      />
                    </div>
                    <div>
                      <Label htmlFor="udharAmount" className="mixed-text">
                        {language === "urdu" ? "رقم" : "Amount"}
                      </Label>
                      <Input
                        id="udharAmount"
                        type="number"
                        value={udharForm.amount}
                        onChange={(e) => setUdharForm({ ...udharForm, amount: e.target.value })}
                        placeholder={language === "urdu" ? "رقم درج کریں" : "Enter amount"}
                        className="mixed-text"
                      />
                    </div>
                    <div>
                      <Label htmlFor="udharDescription" className="mixed-text">
                        {language === "urdu" ? "تفصیل" : "Description"}
                      </Label>
                      <Textarea
                        id="udharDescription"
                        value={udharForm.description}
                        onChange={(e) => setUdharForm({ ...udharForm, description: e.target.value })}
                        placeholder={language === "urdu" ? "ادھار کی تفصیل درج کریں" : "Enter udhar description"}
                        className="mixed-text"
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button onClick={addManualUdhar} className="mixed-text">
                      {language === "urdu" ? "ادھار شامل کریں" : "Add Udhar"}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </TabsContent>

            <TabsContent value="completed" className="space-y-6">
              <Card>
                <CardHeader>
                  <div className="flex justify-between items-center">
                    <CardTitle className="flex items-center gap-2">
                      <CheckCircle className="w-5 h-5" />
                      {language === "urdu" ? "مکمل شدہ آرڈرز (آٹا جا چکا)" : "Completed Orders (Flour Collected)"}
                    </CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {/* Search and Date Filter */}
                    <div className="flex flex-col sm:flex-row gap-4">
                      <div className="flex items-center gap-2">
                        <Search className="w-4 h-4" />
                        <Input
                          placeholder={language === "urdu" ? "کسٹمر تلاش کریں..." : "Search customers..."}
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                          className="flex-1"
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4" />
                        <Input
                          type="date"
                          value={selectedDate.split("/").reverse().join("-")}
                          onChange={(e) => setSelectedDate(new Date(e.target.value).toLocaleDateString("en-GB"))}
                          className="w-auto"
                        />
                      </div>
                    </div>

                    {(() => {
                      // Filter completed transactions by search term and date
                      const filteredCompleted = getCompletedTransactions().filter(({ customer, transaction }) => {
                        const matchesSearch = customer.name.toLowerCase().includes(searchTerm.toLowerCase())
                        const matchesDate = selectedDate ? transaction.date === selectedDate : true
                        return matchesSearch && matchesDate
                      })

                      if (filteredCompleted.length === 0) {
                        return (
                          <p className="text-center text-muted-foreground py-8">
                            {language === "urdu" ? "کوئی مکمل شدہ آرڈر نہیں" : "No completed orders found"}
                          </p>
                        )
                      }

                      // Group filtered completed transactions by date
                      const groupedByDate: { [key: string]: { customer: Customer; transaction: Transaction }[] } = {}

                      filteredCompleted.forEach((item) => {
                        if (!groupedByDate[item.transaction.date]) {
                          groupedByDate[item.transaction.date] = []
                        }
                        groupedByDate[item.transaction.date].push(item)
                      })

                      // Sort dates in descending order
                      const sortedDates = Object.keys(groupedByDate).sort(
                        (a, b) =>
                          new Date(b.split("/").reverse().join("-")).getTime() -
                          new Date(a.split("/").reverse().join("-")).getTime(),
                      )

                      return (
                        <div className="space-y-6">
                          {sortedDates.map((date) => (
                            <div key={date}>
                              <h3 className="text-lg font-semibold mb-4 text-green-700">
                                {language === "urdu" ? `${date} کے مکمل آرڈرز` : `Completed Orders for ${date}`}
                              </h3>
                              <div className="space-y-4 mb-6">
                                {groupedByDate[date].map(({ customer, transaction }) => (
                                  <Card key={transaction.id} className="bg-green-50 border-green-200">
                                    <CardContent className="pt-6">
                                      <div className="flex justify-between items-start">
                                        <div>
                                          <h3 className="font-semibold text-lg">{customer.name}</h3>
                                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm mt-2">
                                            <div>
                                              <p className="font-medium">{language === "urdu" ? "وزن" : "Weight"}</p>
                                              <p>{transaction.weight} kg</p>
                                            </div>
                                            <div>
                                              <p className="font-medium">{language === "urdu" ? "آٹا" : "Flour"}</p>
                                              <p>{transaction.flourReceived.toFixed(2)} kg</p>
                                            </div>
                                            <div>
                                              <p className="font-medium">{language === "urdu" ? "رقم" : "Amount"}</p>
                                              <p>Rs.{transaction.totalAmount.toFixed(0)}</p>
                                            </div>
                                            <div>
                                              <p className="font-medium">
                                                {language === "urdu" ? "ادائیگی" : "Payment"}
                                              </p>
                                              <Badge variant={transaction.paid ? "secondary" : "destructive"}>
                                                {transaction.paid
                                                  ? language === "urdu"
                                                    ? "ادا شدہ"
                                                    : "Paid"
                                                  : language === "urdu"
                                                    ? "باقی"
                                                    : "Pending"}
                                              </Badge>
                                            </div>
                                          </div>
                                        </div>
                                        <div className="flex items-center gap-3">
                                          <Badge variant="default" className="bg-green-600">
                                            {language === "urdu" ? "آٹا لے گیا" : "Flour Collected"}
                                          </Badge>
                                          <Button
                                            size="sm"
                                            variant="outline"
                                            onClick={() => toggleCompletionStatus(customer.id, transaction.id)}
                                            className="text-red-600 border-red-300 hover:bg-red-50"
                                          >
                                            {language === "urdu" ? "آٹا نہیں گیا" : "Flour Not Taken"}
                                          </Button>
                                        </div>
                                      </div>
                                    </CardContent>
                                  </Card>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      )
                    })()}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="reports" className="space-y-6">
              <Tabs defaultValue="daily" className="w-full">
                <TabsList className="grid w-full grid-cols-1 sm:grid-cols-2 gap-1">
                  <TabsTrigger value="daily" className="text-xs sm:text-sm">
                    <span className="sm:hidden">Daily</span>
                    <span className="hidden sm:inline">Daily Reports - روزانہ رپورٹ</span>
                  </TabsTrigger>
                  <TabsTrigger value="monthly" className="text-xs sm:text-sm">
                    <span className="sm:hidden">Monthly</span>
                    <span className="hidden sm:inline">Monthly Reports - ماہانہ رپورٹ</span>
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="daily" className="space-y-4">
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <FileText className="w-5 h-5" />
                        Daily Business Reports - روزانہ کاروباری رپورٹ
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        {getDailyReports().map((report) => (
                          <Card key={report.date} className="bg-muted/30">
                            <CardHeader>
                              <CardTitle className="text-lg">{report.date}</CardTitle>
                            </CardHeader>
                            <CardContent>
                              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2 sm:gap-4 text-xs sm:text-sm mb-4">
                                <div>
                                  <p className="font-medium">Customers - کسٹمرز</p>
                                  <p className="text-lg font-bold">{report.totalCustomers}</p>
                                </div>
                                <div>
                                  <p className="font-medium">Total Weight - کل وزن</p>
                                  <p className="text-lg font-bold">{report.totalWeight.toFixed(2)} kg</p>
                                </div>
                                <div>
                                  <p className="font-medium">Total Flour - کل آٹا</p>
                                  <p className="text-lg font-bold">{report.totalFlour.toFixed(2)} kg</p>
                                </div>
                                <div>
                                  <p className="font-medium">Total Amount - کل رقم</p>
                                  <p className="text-lg font-bold">Rs.{report.totalAmount.toFixed(0)}</p>
                                </div>
                                <div>
                                  <p className="font-medium">Paid - ادا شدہ</p>
                                  <p className="text-lg font-bold text-green-600">Rs.{report.paidAmount.toFixed(0)}</p>
                                </div>
                                <div>
                                  <p className="font-medium">Pending - باقی</p>
                                  <p className="text-lg font-bold text-red-600">Rs.{report.pendingAmount.toFixed(0)}</p>
                                </div>
                              </div>

                              <div className="mt-4">
                                <h4 className="font-semibold mb-2">Customer Details - کسٹمر کی تفصیلات</h4>
                                <div className="overflow-x-auto">
                                  <Table>
                                    <TableHeader>
                                      <TableRow>
                                        <TableHead>Customer Name - کسٹمر کا نام</TableHead>
                                        <TableHead>Total Weight - کل وزن</TableHead>
                                        <TableHead>Grinding Amount - پسائی کی رقم</TableHead>
                                        <TableHead>Total Money - کل پیسے</TableHead>
                                      </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                      {report.customerDetails.map((customer, index) => (
                                        <TableRow key={index}>
                                          <TableCell className="font-medium">{customer.name}</TableCell>
                                          <TableCell>{customer.weight.toFixed(2)} kg</TableCell>
                                          <TableCell>Rs.{customer.grindingAmount.toFixed(0)}</TableCell>
                                          <TableCell>Rs.{customer.amount.toFixed(0)}</TableCell>
                                        </TableRow>
                                      ))}
                                    </TableBody>
                                  </Table>
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="monthly" className="space-y-4">
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <FileText className="w-5 h-5" />
                        Monthly Business Reports - ماہانہ کاروباری رپورٹ
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        {getMonthlyReports().map((report) => (
                          <Card key={report.date} className="bg-muted/30">
                            <CardHeader>
                              <CardTitle className="text-lg">{report.date}</CardTitle>
                            </CardHeader>
                            <CardContent>
                              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2 sm:gap-4 text-xs sm:text-sm mb-4">
                                <div>
                                  <p className="font-medium">Customers - کسٹمرز</p>
                                  <p className="text-lg font-bold">{report.totalCustomers}</p>
                                </div>
                                <div>
                                  <p className="font-medium">Total Weight - کل وزن</p>
                                  <p className="text-lg font-bold">{report.totalWeight.toFixed(2)} kg</p>
                                </div>
                                <div>
                                  <p className="font-medium">Total Flour - کل آٹا</p>
                                  <p className="text-lg font-bold">{report.totalFlour.toFixed(2)} kg</p>
                                </div>
                                <div>
                                  <p className="font-medium">Total Amount - کل رقم</p>
                                  <p className="text-lg font-bold">Rs.{report.totalAmount.toFixed(0)}</p>
                                </div>
                                <div>
                                  <p className="font-medium">Paid - ادا شدہ</p>
                                  <p className="text-lg font-bold text-green-600">Rs.{report.paidAmount.toFixed(0)}</p>
                                </div>
                                <div>
                                  <p className="font-medium">Pending - باقی</p>
                                  <p className="text-lg font-bold text-red-600">Rs.{report.pendingAmount.toFixed(0)}</p>
                                </div>
                              </div>

                              <div className="mt-4">
                                <h4 className="font-semibold mb-2">Customer Details - کسٹمر کی تفصیلات</h4>
                                <div className="overflow-x-auto">
                                  <Table>
                                    <TableHeader>
                                      <TableRow>
                                        <TableHead>Customer Name - کسٹمر کا نام</TableHead>
                                        <TableHead>Total Weight - کل وزن</TableHead>
                                        <TableHead>Grinding Amount - پسائی کی رقم</TableHead>
                                        <TableHead>Total Money - کل پیسے</TableHead>
                                      </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                      {report.customerDetails.map((customer, index) => (
                                        <TableRow key={index}>
                                          <TableCell className="font-medium">{customer.name}</TableCell>
                                          <TableCell>{customer.weight.toFixed(2)} kg</TableCell>
                                          <TableCell>Rs.{customer.grindingAmount.toFixed(0)}</TableCell>
                                          <TableCell>Rs.{customer.amount.toFixed(0)}</TableCell>
                                        </TableRow>
                                      ))}
                                    </TableBody>
                                  </Table>
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>
              </Tabs>
            </TabsContent>

            <TabsContent value="settings" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Settings className="w-5 h-5" />
                    Business Settings - کاروباری سیٹنگز
                  </CardTitle>
                  <CardDescription>
                    Configure rates and deductions for your flour mill - اپنی آٹا چکی کے لیے ریٹ اور کٹائی کی سیٹنگز
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                    <div className="space-y-2">
                      <Label htmlFor="baseDeduction">Base Deduction (kg per 40kg wheat) - بنیادی کٹائی</Label>
                      <Input
                        id="baseDeduction"
                        type="number"
                        step="0.1"
                        value={settings.baseDeduction}
                        onChange={(e) =>
                          setSettings({ ...settings, baseDeduction: Number.parseFloat(e.target.value) || 0 })
                        }
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="cleaningDeduction">
                        Additional Cleaning Deduction (kg per 40kg) - صفائی کی اضافی کٹائی
                      </Label>
                      <Input
                        id="cleaningDeduction"
                        type="number"
                        step="0.1"
                        value={settings.cleaningDeduction}
                        onChange={(e) =>
                          setSettings({ ...settings, cleaningDeduction: Number.parseFloat(e.target.value) || 0 })
                        }
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="grindingFee">Grinding Fee (Rs per 40kg) - پسائی کی فیس</Label>
                      <Input
                        id="grindingFee"
                        type="number"
                        value={settings.grindingFee}
                        onChange={(e) =>
                          setSettings({ ...settings, grindingFee: Number.parseFloat(e.target.value) || 0 })
                        }
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="flourRate">Flour Rate (Rs per kg) - آٹے کا ریٹ</Label>
                      <Input
                        id="flourRate"
                        type="number"
                        value={settings.flourRate}
                        onChange={(e) =>
                          setSettings({ ...settings, flourRate: Number.parseFloat(e.target.value) || 0 })
                        }
                      />
                    </div>
                  </div>

                  <Card className="bg-muted/50">
                    <CardHeader>
                      <CardTitle className="text-lg">Current Settings Summary - موجودہ سیٹنگز کا خلاصہ</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-4 text-xs sm:text-sm">
                        <div>
                          <p>
                            <strong>Without Cleaning (40kg) - بغیر صفائی:</strong>
                          </p>
                          <p>Deduction - کٹائی: {settings.baseDeduction}kg</p>
                          <p>Flour - آٹا: {40 - settings.baseDeduction}kg</p>
                          <p>Fee - فیس: Rs.{settings.grindingFee}</p>
                        </div>
                        <div>
                          <p>
                            <strong>With Cleaning Paid (40kg) - صفائی کے ساتھ:</strong>
                          </p>
                          <p>Deduction - کٹائی: {settings.baseDeduction}kg</p>
                          <p>Flour - آٹا: {40 - settings.baseDeduction}kg</p>
                          <p>Fee - فیس: Rs.{settings.grindingFee + settings.flourRate}</p>
                        </div>
                        <div>
                          <p>
                            <strong>No Deduction (40kg) - کوئی کٹائی نہیں:</strong>
                          </p>
                          <p>Deduction - کٹائی: 0kg</p>
                          <p>Flour - آٹا: 40kg</p>
                          <p>Fee - فیس: Rs.{settings.grindingFee + settings.baseDeduction * settings.flourRate}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </>
  )
}
