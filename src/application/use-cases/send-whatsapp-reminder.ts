import { DebtRepository } from "@/application/ports/debt-repository";
import { SettingsRepository } from "@/application/ports/settings-repository";
import { CustomerRepository } from "@/application/ports/customer-repository";
import { SendWhatsAppResponseDTO } from "@/application/dtos/debt.dto";
import { AuthScope } from "@/domain/value-objects/auth-scope";

function formatMoney(amount: number, currency: "usd" | "bs"): string {
  if (currency === "usd") {
    return `$${amount.toFixed(2)}`;
  }
  return `Bs ${amount.toLocaleString("es-VE", { minimumFractionDigits: 2 })}`;
}

export async function sendWhatsAppReminder(
  scope: AuthScope,
  debtRepository: DebtRepository,
  customerRepository: CustomerRepository,
  settingsRepository: SettingsRepository,
  debtId: string,
  baseUrl: string
): Promise<SendWhatsAppResponseDTO> {
  const debt = await debtRepository.findById(scope.orgId, debtId);
  if (!debt) {
    throw new Error("Deuda no encontrada");
  }

  const customer = await customerRepository.findById(scope.orgId, debt.customerId);
  if (!customer) {
    throw new Error("Cliente no encontrado");
  }

  const settings = await settingsRepository.findByOrg(scope.orgId);
  const currentRate = settings?.bcvRate || debt.exchangeRate;

  // Calculate current amounts using today's rate
  const currentAmountBs = debt.amountUsd * currentRate;

  const portalUrl = `${baseUrl}/pay/${debt.id}`;

  const message = `Hola ${customer.name}, te recordamos que tienes una deuda pendiente:

💵 ${formatMoney(debt.amountUsd, "usd")}
💰 ${formatMoney(currentAmountBs, "bs")} (tasa BCV: ${currentRate.toFixed(2)})
${debt.description ? `\n📝 ${debt.description}` : ""}
${debt.dueDate ? `\n📅 Vence: ${new Date(debt.dueDate).toLocaleDateString("es-VE")}` : ""}

Puedes reportar tu pago aquí:
${portalUrl}

¡Gracias!`;

  // Remove + from phone number for wa.me link
  const phoneNumber = customer.phone.replace(/[^\d]/g, "");
  const encodedMessage = encodeURIComponent(message);
  const waUrl = `https://wa.me/${phoneNumber}?text=${encodedMessage}`;

  return {
    waUrl,
    message,
  };
}
