import TeacherDirectory from '../components/TeacherDirectory';

export default function Teachers() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
      <h1 className="section-title mb-6">Teachers</h1>
      <TeacherDirectory filters />
    </div>
  );
}
