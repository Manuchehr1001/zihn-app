import { RefreshControl } from 'react-native';

import { useApp } from '@/lib/app';
import GuestHome from '@/screens/GuestHome';
import ParentHome from '@/screens/ParentHome';
import StaffHome from '@/screens/StaffHome';
import StudentHome from '@/screens/StudentHome';
import TeacherHome from '@/screens/TeacherHome';
import { Header } from '@/ui/Header';
import { Loading, Note, Page } from '@/ui/kit';
import { C } from '@/ui/theme';

export default function Home() {
  const { role, t, loading, refresh, error, db, session } = useApp();
  const title = role === 'teacher' ? t('tab_today') : role === 'staff' ? t('tab_panel') : role === 'parent' ? t('kids') : t('tab_home');
  const empty = role !== 'guest' && loading && !db.groups.length && !db.students.length;
  return (
    <Page header={<Header title={title} />} refresh={<RefreshControl refreshing={loading} onRefresh={refresh} tintColor={C.lime} />}>
      {error ? <Note text={error} color={C.coral} /> : null}
      {empty ? <Loading /> : role === 'guest' || !session ? <GuestHome /> : role === 'parent' ? <ParentHome /> : role === 'teacher' ? <TeacherHome /> : role === 'staff' ? <StaffHome /> : <StudentHome />}
    </Page>
  );
}
