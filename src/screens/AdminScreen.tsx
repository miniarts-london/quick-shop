// TODO 12: an admin page where the shop owner adds, edits and deletes products,
// with photos.
//
// It's a screen in this same app, so it works in the browser (npx expo start,
// press w, or your Vercel site) and on the phone. Whatever you save here goes
// into the `products` table and Storage, and the shop list picks it up
// (TODO 10 + 11). Do TODO 11 first, and README section 11 (admin.sql).
//
// Who can use it: only emails in the `admins` table (supabase/admin.sql).
// Customers who find this screen still can't save anything: the database
// rules refuse them. Hiding the button (TODO 12h) is just tidiness.
//
// Package: run this on your Mac, in the project folder:
//   npx expo install expo-image-picker
// Then:  import * as ImagePicker from 'expo-image-picker'
//
// How the page works: one form, two modes.
//   editingId === null  -> "Add a product". Save = insert a new row.
//   editingId === 5     -> "Edit product 5". Save = update row 5.
// Pressing Edit on a product in the list fills the form and sets editingId.

import { useEffect, useState } from 'react'
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import type { Session } from '@supabase/supabase-js'
import { formatPrice, isExternalImage, type Category, type Product } from '../shared/data'
import { supabase } from '../shared/supabase'
import { useProducts } from '../shared/ProductsContext'
import SignInScreen from './SignInScreen'
import * as ImagePicker from 'expo-image-picker'
import { showAlert } from '../shared/alert'

const categories: Category[] = ['Drinks', 'Snacks', 'Gear']

export default function AdminScreen() {
  const { products, reload } = useProducts()
  const [session, setSession] = useState<Session | null>(null)
  const [isAdmin, setIsAdmin] = useState(false)

  // The form
  const [editingId, setEditingId] = useState<number | null>(null)
  const [name, setName] = useState('')
  const [price, setPrice] = useState('') // what they type, e.g. "4.50"
  const [category, setCategory] = useState<Category>('Drinks')
  const [description, setDescription] = useState('')
  const [photo, setPhoto] = useState<ImagePicker.ImagePickerAsset | null>(null) // TODO 12b
  // TODO 12b: a state for a NEWLY chosen photo. The picker gives you an
  //   "asset"; keeping the whole thing is easiest:
  //     const [photo, setPhoto] = useState<ImagePicker.ImagePickerAsset | null>(null)
  //   null = no new photo picked. When editing, that means "keep the old one".
  const [saving, setSaving] = useState(false)

  // The product being edited (or undefined when adding). Handy for its current
  // photo: editingProduct?.imageUrl and editingProduct?.imagePath.
  const editingProduct = products.find((p) => p.id === editingId)
  const previewUri = photo?.uri ?? editingProduct?.imageUrl

  useEffect(() => {
    const getSession = async () => {
      const { data } = await supabase.auth.getSession()
      setSession(data.session)
    }

    getSession()

    const { data: {subscription} } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
    })

    return () => {
      subscription.unsubscribe()
    }
  }, []);

  useEffect(() => {
    if (!session) {
      setIsAdmin(false)
      return
    }

    const checkAdmin = async () => {
      const { data } = await supabase.rpc('is_admin')
      setIsAdmin(data === true)
    }

    checkAdmin()
  }, [session]);

  // TODO 12c: write `const pickPhoto = async () => { ... }`:
  //     const result = await ImagePicker.launchImageLibraryAsync({
  //       mediaTypes: ['images'],
  //       allowsEditing: true,   // lets you crop to a square on the phone
  //       aspect: [1, 1],
  //       quality: 0.7,          // smaller file, still looks fine
  //     })
  //     if (!result.canceled) setPhoto(result.assets[0])
  //   On the web it opens the normal "choose file" window. It must be called
  //   straight from a button press (browsers block it otherwise).
  const pickPhoto = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    })
    if (!result.canceled) setPhoto(result.assets[0])
  }

  // TODO 12d: fill in these two.
  //   resetForm: back to "add" mode. setEditingId(null), and every form state
  //     back to its starting value ('' / 'Drinks' / null for the photo).
  //   startEdit(p): copy the product into the form.
  //     setEditingId(p.id), setName(p.name), setCategory(p.category),
  //     setDescription(p.description), setPhoto(null), and the price as text:
  //       setPrice((p.priceInPence / 100).toFixed(2))   // 450 -> "4.50"
  //     The form is below the list, so on a long list you may want to scroll
  //     up/down to it. Optional; ignore for now.
  const resetForm = () => {
    setEditingId(null)
    setName('')
    setPrice('')
    setCategory('Drinks')
    setDescription('')
    setPhoto(null)
  }
  const startEdit = (_p: Product) => {
    setEditingId(_p.id)
    setName(_p.name)
    setPrice((_p.priceInPence / 100).toFixed(2))
    setCategory(_p.category)
    setDescription(_p.description)
    setPhoto(null)
  }

  // TODO 12e: write `const saveProduct = async () => { ... }`. In order:
  //   1. Check the form. Name not empty, and the price is a number:
  //        const pence = Math.round(parseFloat(price) * 100)
  //      (Number.isNaN(pence) or pence < 0 means it's not valid.)
  //      When ADDING (editingId === null) a photo is required too. When editing
  //      it isn't (no new photo = keep the old one).
  //      If anything's wrong: showAlert('Missing info', '...') and return.
  //      (import { showAlert } from '../shared/alert', which works in the browser too.)

  const saveProduct = async () => {
    if (!name.trim()) {
      showAlert('Missing info', 'Name is required.')
      return
    }
    const pence = Math.round(parseFloat(price) * 100)
    if (Number.isNaN(pence) || pence < 0) {
      showAlert('Missing info', 'Price must be a valid number.')
      return
    }
    if (editingId === null && !photo) {
      showAlert('Missing info', 'Photo is required.')
      return
    }

    try {
      setSaving(true)
      let newPath: string | null = null
      if (photo) {
        const ext = photo.mimeType === 'image/png' ? 'png' : 'jpg'
        newPath = `${Date.now()}.${ext}`
        const bytes = await fetch(photo.uri).then((res) => res.arrayBuffer())
        const { error: uploadError } = await supabase.storage
          .from('product-images')
          .upload(newPath, bytes, { contentType: photo.mimeType ?? 'image/jpeg' })
        if (uploadError) {
          showAlert('Upload error', uploadError.message)
          return
        }
      }
      
      const row: any = {
        name,
        price_in_pence: pence,
        category,
        description,
      }
      
      if (newPath) {
        row.image_path = newPath
      }

      const res = editingId === null
      ? await supabase.from('products').insert(row)
      : await supabase.from('products').update(row).eq('id', editingId)
      
      if (res.error) {
        showAlert('Error', res.error.message)
        return
      }

      // Demo products link to photos elsewhere: nothing to delete from Storage.
      if (editingId !== null && newPath && editingProduct?.imagePath && !isExternalImage(editingProduct.imagePath)) {
        await supabase.storage.from('product-images').remove([editingProduct.imagePath])
      }

      showAlert('Saved', 'Product saved successfully.')
      resetForm()
      reload()

    } finally {
      setSaving(false)
    }
  }

  //   2. setSaving(true), then try { ... } finally { setSaving(false) } like TODO 8f.
  //   3. If a new photo was picked, upload it first. A unique name each time,
  //      so a new photo never has the same link as the old one (phones and
  //      browsers cache images by link):
  //        const ext = photo.mimeType === 'image/png' ? 'png' : 'jpg'
  //        const newPath = `${Date.now()}.${ext}`
  //      Get the file's bytes (this line works on the web AND on phones):
  //        const bytes = await fetch(photo.uri).then((res) => res.arrayBuffer())
  //      Then:
  //        const { error: uploadError } = await supabase.storage
  //          .from('product-images')
  //          .upload(newPath, bytes, { contentType: photo.mimeType ?? 'image/jpeg' })
  //      If uploadError: showAlert it and return. ("new row violates row-level
  //      security" here means your email isn't in the admins table.)
  //   4. Build the row. The table uses snake_case:
  //        const row = { name, price_in_pence: pence, category, description }
  //      and only if there's a new photo, add image_path: newPath. (Leaving
  //      image_path out of an update keeps the old photo.)
  //   5. Save it:
  //        adding:  await supabase.from('products').insert(row)
  //        editing: await supabase.from('products').update(row).eq('id', editingId)
  //      .eq('id', editingId) is the WHERE: without it, update would try to
  //      change every product! Check the error like before.
  //   6. Editing with a new photo, and it all worked? Delete the old file so
  //      Storage doesn't fill up with unused photos:
  //        if (editingProduct?.imagePath) await supabase.storage
  //          .from('product-images').remove([editingProduct.imagePath])
  //      (Do this LAST: if the save failed, the product still has its old photo.)
  //   7. showAlert('Saved', ...), resetForm(), and reload() so the list and the
  //      shop show the change straight away.

  // TODO 12f: write `const confirmDelete = (p: Product) => { ... }`.
  //   Ask first, like TODO 7:
  //     showAlert('Delete product?', `${p.name} will be removed from the shop.`, [
  //       { text: 'Cancel', style: 'cancel' },
  //       { text: 'Delete', style: 'destructive', onPress: () => deleteProduct(p) },
  //     ])
  //   and `const deleteProduct = async (p: Product) => { ... }` that:
  //     1. await supabase.from('products').delete().eq('id', p.id)   (the .eq again!)
  //     2. if that worked and p.imagePath: remove the photo from Storage (like 12e step 6)
  //     3. if (editingId === p.id) resetForm()
  //     4. reload()
  //   Old orders keep working: they store { productId, quantity }, and the
  //   order email already falls back to "Product 5" for a missing name.
  const deleteProduct = async (_p: Product) => {
    try {
      setSaving(true)
      const res = await supabase.from('products').delete().eq('id', _p.id)
      if (res.error) {
        showAlert('Error', res.error.message)
        return
      }
      if (_p.imagePath && !isExternalImage(_p.imagePath)) {
        await supabase.storage.from('product-images').remove([_p.imagePath])
      }
      if (editingId === _p.id) resetForm()
      reload()
    } finally {
      setSaving(false)
    }
  }
  
  const confirmDelete = (_p: Product) => {
    showAlert('Delete product?', `${_p.name} will be removed from the shop.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteProduct(_p) },
    ])
  }

  if (!session) return <SignInScreen />

  if (!isAdmin) {
    return <Text style={styles.message}>This page is for the shop owner. Signed in as {session.user.email}.</Text>
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Products</Text>
      {products.map((p) => (
        <View key={p.id} style={[styles.productRow, p.id === editingId && styles.productRowActive]}>
          {  
            p.imageUrl ? (
              <Image source={{ uri: p.imageUrl }} style={styles.thumb} />
            ) : (
              <Text style={styles.thumbEmoji}>{p.emoji}</Text>
            )
          }
          <View style={styles.productInfo}>
            <Text style={styles.productName}>{p.name}</Text>
            <Text style={styles.productMeta}>{p.category} · {formatPrice(p.priceInPence)}</Text>
          </View>
          <Pressable onPress={() => startEdit(p)} style={styles.smallButton}>
            <Text>Edit</Text>
          </Pressable>
          <Pressable onPress={() => confirmDelete(p)} style={[styles.smallButton, styles.deleteButton]}>
            <Text style={styles.deleteText}>Delete</Text>
          </Pressable>
        </View>
      ))}

      <Text style={[styles.title, styles.formTitle]}>
        {editingId === null ? 'Add a product' : `Edit: ${editingProduct?.name ?? ''}`}
      </Text>

      <Text style={styles.label}>Name</Text>
      <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="e.g. Ceramic mug" />

      <Text style={styles.label}>Price (£)</Text>
      <TextInput style={styles.input} value={price} onChangeText={setPrice} placeholder="e.g. 12.00" keyboardType="decimal-pad" />

      <Text style={styles.label}>Category</Text>
      <View style={styles.row}>
        {categories.map((c) => (
          <Pressable key={c} onPress={() => setCategory(c)} style={[styles.chip, category === c && styles.chipActive]}>
            <Text style={category === c ? styles.chipTextActive : undefined}>{c}</Text>
          </Pressable>
        ))}
      </View>

      <Text style={styles.label}>Description</Text>
      <TextInput style={[styles.input, styles.multiline]} value={description} onChangeText={setDescription} multiline />

      <Text style={styles.label}>Photo</Text>
      <Pressable onPress={pickPhoto} style={styles.secondaryButton}>
        <Text>{editingId === null ? 'Choose photo' : 'Change photo'}</Text>
      </Pressable>
      {
        previewUri ? <Image source={{ uri: previewUri }} style={styles.preview} /> : null
      }
      <Pressable onPress={saveProduct} style={[styles.button, saving && styles.buttonDisabled]} disabled={saving}>
        <Text style={styles.buttonText}>{saving ? 'Saving...' : editingId === null ? 'Add product' : 'Save changes'}</Text>
      </Pressable>
      {editingId !== null && (
        <Pressable onPress={resetForm} style={styles.secondaryButton}>
          <Text>Cancel editing</Text>
        </Pressable>
      )}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 6, maxWidth: 700, width: '100%', alignSelf: 'center' },
  title: { fontSize: 22, fontWeight: '700', marginBottom: 8 },
  formTitle: { marginTop: 24 },
  message: { padding: 24, fontSize: 16 },
  productRow: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 8, borderRadius: 8, backgroundColor: '#fff', borderWidth: 1, borderColor: '#e5e5e5' },
  productRowActive: { borderColor: '#222', borderWidth: 2 },
  thumb: { width: 48, height: 48, borderRadius: 6 },
  thumbEmoji: { width: 48, fontSize: 32, textAlign: 'center' },
  productInfo: { flex: 1 },
  productName: { fontWeight: '600' },
  productMeta: { color: '#666', marginTop: 2 },
  smallButton: { paddingVertical: 6, paddingHorizontal: 12, borderRadius: 6, backgroundColor: '#eee' },
  deleteButton: { backgroundColor: '#fde8e8' },
  deleteText: { color: '#b42318' },
  label: { fontWeight: '600', marginTop: 10 },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 10, backgroundColor: '#fff' },
  multiline: { minHeight: 80, textAlignVertical: 'top' },
  row: { flexDirection: 'row', gap: 8 },
  chip: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: 8, backgroundColor: '#ddd' },
  chipActive: { backgroundColor: '#222' },
  chipTextActive: { color: '#fff' },
  preview: { width: 160, height: 160, borderRadius: 8, marginTop: 8 },
  button: { marginTop: 20, backgroundColor: '#222', borderRadius: 10, padding: 14, alignItems: 'center' },
  buttonDisabled: { opacity: 0.5 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  secondaryButton: { marginTop: 8, padding: 12, borderRadius: 10, backgroundColor: '#eee', alignItems: 'center' },
})

// TODO 12h: open this screen from App.tsx.
//   1. Add  | { name: 'admin' }  to the Screen type.
//   2. Render it:  {screen.name === 'admin' && <AdminScreen />}
//   3. Add an "Admin" Pressable in the header that does setScreen({ name: 'admin' }).
//      Simplest: always show it (non-admins just see the "for the shop owner"
//      message). Tidier: only on the web,  Platform.OS === 'web'  (Platform
//      from 'react-native'), so the phone app stays customer-only.
