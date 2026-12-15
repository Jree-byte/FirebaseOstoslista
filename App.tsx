import { StatusBar } from 'expo-status-bar';
import { Button, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { firestore, collection, addDoc, ITEMS, serverTimestamp, query, orderBy, onSnapshot, doc, deleteDoc } from './firebase/Config';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import React, { useEffect, useState } from 'react';


export default function App() {
  const [isSending, setIsSending] = useState(false)
  const [item, setItem] = useState<{ id: string; text: string }[]>([]);
  const [newItem, setNewItem] = useState<string>('');
  const [isDeleted, setDeleted] = useState(false);


  //ostosten haku firestoresta ja päivitys reaaliajassa
  useEffect(() => {
    const colRef = collection(firestore, ITEMS)
    const q = query(colRef, orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snap) => {
      const rows: { id: string; text: string }[] = snap.docs.map(d => {
        const data = d.data() as any;
        const text = data.text ?? '';
        const created = data.createdAt?.toDate ?
          data.createdAt.toDate() : data.createdAt ?? null;
        const time = created ? new Date(created).toLocaleString() : 'unknown';
        return { id: d.id, text: `${time} — ${text}` };
      });
      setItem(rows);
    }, (err) => {
      console.error('onSnapshot error', err);
    });
    return () => { unsubscribe(); };
  }, []);

  // uusien itemien lisääminen Firestoreen
  const handleSend = async (): Promise<void> => {
    if (!newItem.trim()) return;
    setIsSending(true);
    try {
      const colRef = collection(firestore, ITEMS);
      await addDoc(colRef, {
        text: newItem,
        createdAt: serverTimestamp(),
      });
      setNewItem('');
    } catch (err) {
      console.error('Failed to save item', err);
    } finally {
      setIsSending(false);
    }
  }
  const handleDelete = async (id: string): Promise<void> => {
    try {
      const docRef = doc(firestore, ITEMS, id);
      await deleteDoc(docRef);
    } catch (err) {
      console.error('Failed to delete item', err);
    }
  };
  return (
    //ostokset näytetään scrollviewissa ja uudet ostokset lisätään tekstikentän ja napin avulla
    <SafeAreaProvider>
      <SafeAreaView style={styles.container}>
        <View style={styles.form}>
          <TextInput
            placeholder='New item...'
            value={newItem}
            onChangeText={setNewItem}
          />
          <Button title="Send" onPress={handleSend} disabled={isSending} />

        </View>
        <ScrollView
          style={{ width: '100%', marginTop: 8 }}
          contentContainerStyle={{ paddingBottom: 16 }}
        >
          {item.map((m, i) => (
            <View key={m.id} style={{ paddingVertical: 4 }}>
              <View style={{ flex: 1 }}>
                <TextInput editable={false} value={m.text} />
              </View>

              <Button
                title="Delete"
                onPress={() => handleDelete(m.id)}
                disabled={isDeleted}
              />
            </View>
          ))}
        </ScrollView>

        <StatusBar style="auto" />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'flex-start',
    margin: 8,
    marginVertical: 40
  },
  form: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: 16,
  }
});