import Agenda from '../../pages/agenda/Agenda'
import Settings from '../../pages/settings/Settings'
import Clients from '../../pages/clients/Clients'
import Employees from '../../pages/employees/Employees'
import Services from '../../pages/services/Services'
import Countries from '../../pages/countries/Countries'
import Languages from '../../pages/languages/Languages'
import AdminTemplates from '../../pages/admin-templates/AdminTemplates'
import AdminDashboard from '../../pages/admin/AdminDashboard'
import Home from '../../pages/home/Home'
import WhatsAppStatus from '../../pages/whatsapp/WhatsAppStatus'
import Automations from '../../pages/automations/Automations'
import Hours from '../../pages/hours/Hours'
import Availability from '../../pages/availability/Availability'
import Templates from '../../pages/templates/Templates'
import OnlineBooking from '../../pages/onlinebooking/OnlineBooking'

export default function AppPages({
  currentPage,
  user,
  whatsappConnected,
  whatsappPhone,
  whatsappQr,
  whatsappConnecting,
  navigate,
  onDisconnectWhatsApp,
  onReconnectWhatsApp,
}) {
  return (
    <>
      {currentPage === 'admin-dashboard' && (
        <AdminDashboard user={user} navigate={navigate} />
      )}

      {currentPage === 'home' && (
        <Home
          user={user}
          whatsappConnected={whatsappConnected}
          whatsappPhone={whatsappPhone}
          navigate={navigate}
        />
      )}

      {currentPage === 'agenda' && <Agenda user={user} navigate={navigate} />}

      {currentPage === 'clients' && <Clients user={user} />}

      {currentPage === 'employees' && <Employees user={user} />}

      {currentPage === 'services' && <Services user={user} />}

      {currentPage === 'countries' && <Countries user={user} />}

      {currentPage === 'languages' && <Languages user={user} />}

      {currentPage === 'admin-templates' && <AdminTemplates user={user} />}

      {currentPage === 'templates' && <Templates user={user} />}

      {currentPage === 'whatsapp' && (
        <WhatsAppStatus
          whatsappConnected={whatsappConnected}
          whatsappPhone={whatsappPhone}
          whatsappQr={whatsappQr}
          whatsappConnecting={whatsappConnecting}
          onDisconnect={onDisconnectWhatsApp}
          onReconnect={onReconnectWhatsApp}
        />
      )}

      {currentPage === 'hours' && <Hours user={user} />}

      {currentPage === 'availability' && <Availability user={user} />}

      {currentPage === 'online-booking' && <OnlineBooking user={user} />}

      {currentPage === 'automations' && <Automations user={user} />}

      {currentPage === 'settings' && <Settings user={user} />}
    </>
  )
}
