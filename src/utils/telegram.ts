import { LocalDB } from '../data';
import { triggerToast } from '../components/Toast';

export interface TelegramLogItem {
  id: string;
  timestamp: string;
  recipient: string;
  role: string;
  type: 'ማስታወቂያ' | 'ክፍል (Class)';
  message: string;
  status: 'Sent' | 'Failed';
}

export const TelegramService = {
  /**
   * Simulates broadcasting a Telegram message to students and/or teachers.
   */
  broadcast: (
    type: 'ማስታወቂያ' | 'ክፍል (Class)',
    title: string,
    body: string,
    targetAudience: 'ለሁሉም' | 'ለመምህራን' | 'ለተማሪዎች' = 'ለሁሉም'
  ): { totalSent: number; recipientList: string[] } => {
    const students = LocalDB.getStudents();
    const teachers = LocalDB.getTeachers();
    
    const recipientList: string[] = [];
    const logs = LocalDB.getTelegramLogs();

    const formattedMessage = `📢 [ሰንበት ትምህርት ቤት ቴሌግራም ቦት]\n\n📌 ርዕስ፦ ${title}\n📝 መግለጫ፦ ${body}\n\n📅 ቀን፦ ${new Date().toLocaleDateString('am-ET')}`;

    // Target Students
    if (targetAudience === 'ለሁሉም' || targetAudience === 'ለተማሪዎች') {
      students.forEach((student) => {
        if (student.telegramUsername && student.telegramUsername.trim()) {
          const username = student.telegramUsername.startsWith('@') 
            ? student.telegramUsername 
            : `@${student.telegramUsername}`;
            
          recipientList.push(username);

          logs.unshift({
            id: `tlog-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
            timestamp: new Date().toISOString(),
            recipient: username,
            role: 'ተማሪ',
            type,
            message: formattedMessage,
            status: 'Sent'
          });
        }
      });
    }

    // Target Teachers
    if (targetAudience === 'ለሁሉም' || targetAudience === 'ለመምህራን') {
      teachers.forEach((teacher) => {
        if (teacher.telegramUsername && teacher.telegramUsername.trim()) {
          const username = teacher.telegramUsername.startsWith('@') 
            ? teacher.telegramUsername 
            : `@${teacher.telegramUsername}`;
            
          recipientList.push(username);

          logs.unshift({
            id: `tlog-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
            timestamp: new Date().toISOString(),
            recipient: username,
            role: 'መምህር',
            type,
            message: formattedMessage,
            status: 'Sent'
          });
        }
      });
    }

    LocalDB.saveTelegramLogs(logs);

    if (recipientList.length > 0) {
      triggerToast(`የቴሌግራም መልዕክት ለ ${recipientList.length} ተጠቃሚዎች ተልኳል!`, 'success');
    }

    return {
      totalSent: recipientList.length,
      recipientList
    };
  }
};
