import json, numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.decomposition import TruncatedSVD
docs=json.load(open('index/terms.json'))
tf=TfidfVectorizer(tokenizer=str.split,token_pattern=None,min_df=2,sublinear_tf=True)
x=tf.fit_transform(docs)
svd=TruncatedSVD(n_components=192,n_iter=6,random_state=12).fit(x)
weights=svd.components_.T*tf.idf_[:,None]
weights.astype('<f4').tofile('index/basis.bin')
json.dump(tf.get_feature_names_out().tolist(),open('index/vocab.json','w'))
print('LSA',x.shape,float(svd.explained_variance_ratio_.sum()))
